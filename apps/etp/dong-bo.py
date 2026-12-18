#!/usr/bin/env python3
"""ĐỒNG BỘ KHO ETP (etp.on.tc — anh 24/10/2026). Chạy trên box3 bằng systemd etp-dong-bo.timer (10 phút/lần, anh cho phép 24/10/2026).
Kéo về schema `etp` (migration 0313):
  · camp: danh sách camp Ethopex (1 lượt gọi) + chi tiết ad (creative / content / ad_id / lịch) CHỈ cho camp mới hoặc updated_at đổi
  · so_ngay: Report camp × ngày — lượt đầu từ 19/10, các lượt sau 3 ngày gần nhất (doanh thu về trễ, ghi đè)
  · so_gio: Report phim × giờ cho hôm nay + hôm qua (mỗi ngày một lượt gọi)
  · bc_ad_ngay / bc_ad (0462, anh 23/11/2026 "kéo hết về"): Report ad × nước × ngày đủ 17 cột đếm / tiền + chiều của ad (lịch sử đổi ở bc_ad_doi) — 3 ngày gần nhất + lấp ngược 2 ngày / lượt
  · phim / creative: studio (xv_phim kinh_thanh.ethopex, ethopex_cta_dat, ethopex_cta_thay, ethopex_tu_choi, ethopex_the_loai, ethopex_phim_tk) + spy (tên, nguồn, url)
  · nhat_ky: chép dòng mới từ studio ethopex_nhat_ky (bản đó chỉ giữ 1000 dòng — kho giữ hết)
Ghi bằng psql + jsonb_to_recordset (không cần thư viện ngoài). Lỗi một phần không chặn phần khác; ghi lượt vào etp.dong_bo.
Dùng: dong-bo.py [--day-du]   (--day-du = kéo lại chi tiết mọi camp + số từ 19/10) · dong-bo.py --xem-dem [ngày] (bảng chụp đêm, chỉ đọc)"""
import datetime as dt, json, os, re, subprocess, sys, tempfile, time, urllib.error, urllib.request
T_BAT, TRAN_LUOT = time.time(), 900   # TRAN_LUOT = TimeoutStartSec của etp-dong-bo.service — bước dịch sẵn chỉ dùng phần còn dư
con_lai = lambda: TRAN_LUOT - (time.time() - T_BAT)   # giây còn tới lúc systemd giết lượt
# MỐC TỪNG BƯỚC (23/11/2026: lượt vượt trần 900 s bị systemd giết thì mất hết print vì stdout đệm khối) — in ngay, dòng nào ra là bước đó đã tới
sys.stdout.reconfigure(line_buffering=True); MOC = []
def moc(ten): MOC.append([ten, round(time.time() - T_BAT)]); print(f"⏱ {MOC[-1][1]}s {ten}")
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import ethopex_api as EA   # cổng chung: tài khoản nhà / ngoài (anh 28/10/2026)
DB = os.environ["DATABASE_URL"]
SPY = subprocess.run(["bash", "-c", ". /root/.secrets/spy.env; echo $DATABASE_URL"], capture_output=True, text=True).stdout.strip()
def q(s, db=DB):
    r = subprocess.run(["psql", db, "-qtA", "-v", "ON_ERROR_STOP=1", "-f", "-"], input=s, capture_output=True, text=True)
    if r.returncode: raise RuntimeError(r.stderr.strip()[-400:])
    return r.stdout.strip()
# XEM CHỤP ĐÊM (anh 18/11/2026): dong-bo.py --xem-dem [ngày] — chỉ đọc etp.dem_chup, thoát trước khi chọn token / gọi Ethopex
if __name__ == "__main__" and "--xem-dem" in sys.argv:
    import dem_chup as _DC; _a = [x for x in sys.argv[1:] if not x.startswith("--")]; _DC.xem(q, _a[0] if _a else None, "--het" in sys.argv); sys.exit(0)
khoa = lambda ten, rong="{}": json.loads(q(f"select coalesce(gia_tri, '{rong}'::jsonb)::text from xv_khoa_ngoai where ten='{ten}'") or rong)
# TOKEN DỰ PHÒNG (#1667 anh 18/11/2026): mỗi lượt chọn lại token đang dùng TRƯỚC khi đọc — token Nhà hết hạn thì chuyển sang phiên Ethopex của Sơn
# (đọc được camp nhà mới nhận), Nhà có token mới thì quay về Nhà. Mọi script đọc access_token sau dòng này đều theo.
# TỰ GIA HẠN TOKEN NHÀ (anh 17/12/2026): còn < 5 ngày thì ket-nha.py --gia-han gọi cổng làm mới của Ethopex rồi cất token mới — trước khi chọn token
try:
    _gh = subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "ket-nha.py"), "--gia-han"], capture_output=True, text=True, timeout=120)
    GIA_HAN = json.loads((_gh.stdout.strip().splitlines() or ["{}"])[-1] or "{}")
except Exception as e: GIA_HAN = {"ok": False, "loi": f"gia hạn token lỗi: {str(e)[:160]}"}
try: TOKEN = EA.chon_token()
except Exception as e: TOKEN = {"nguon": "?", "loi": f"chọn token lỗi: {str(e)[:200]}"}
T = q("select gia_tri->>'access_token' from xv_khoa_ngoai where ten='ethopex'")
H = {"authorization": "Bearer " + T, "content-type": "application/json", "user-agent": "etp-dong-bo"}
def api(p, b=None):
    for i in range(3):
        try: return json.load(urllib.request.urlopen(urllib.request.Request("https://api.ethopex.dev" + p, data=json.dumps(b).encode() if b is not None else None, method="POST" if b is not None else "GET", headers=H), timeout=120))
        except OSError as e:
            if (isinstance(e, urllib.error.HTTPError) and e.code < 500) or i == 2: raise
            time.sleep(5 * (i + 1))
def bc(cols, gb, tu, den):
    # đủ mọi trang qua cổng chung (máy chủ cắt 10.000 dòng / trang — xin 50.000 một lượt là mất dòng khi kho lớn); dong-bo cần cả camp ngoài nên dùng doc_het (không lọc nhà)
    return EA.doc_het("/api/v1/report", {"columns": cols, "group_by": gb, "filters": {}, "metric_conditions": [], "limit": 10000, "page": 1, "page_size": 10000, "date_from": tu, "date_to": den}, 120)["rows"]

def _roas(sp):
    """ROAS goal đang đặt ở Ad Set (bid_constraints.roas_average_floor; Meta có lúc trả ×10000) — None khi camp không bid ROAS"""
    v = (sp.get("bid_constraints") or {}).get("roas_average_floor")
    try: v = float(v)
    except (TypeError, ValueError): return None
    return round(v / 10000 if v > 100 else v, 4)

def ghi(bang, rows, khoa_, cot):
    """upsert rows (list dict) vào etp.<bang>; cot = {tên cột: kiểu}"""
    if not rows: return 0
    # MỘT KHOÁ MỘT HÀNG (05/11/2026 trang_phim: danh sách lật trang trôi → hai hàng cùng khoá → "ON CONFLICT DO UPDATE cannot affect row a second time", cả bảng không ghi) — hàng sau thắng
    rows = list({tuple(r.get(k) for k in khoa_): r for r in rows}.values())
    j = json.dumps(rows, ensure_ascii=False, default=str)
    dk = ", ".join(f"{c} {t}" for c, t in cot.items()); cs = ", ".join(cot)
    cap = ", ".join(f"{c} = excluded.{c}" for c in cot if c not in khoa_) + ", cap_nhat = now()"
    q(f"insert into etp.{bang} ({cs}) select {cs} from jsonb_to_recordset($J${j}$J$::jsonb) as x({dk}) on conflict ({', '.join(khoa_)}) do update set {cap}")
    return len(rows)

# ── KHO THÔ REPORT THEO AD (anh 23/11/2026 "cơ bản là kéo hết về" — etp:keo-het-report-2311, migration 0462): mọi cột đếm / tiền ở hạt ad × nước × ngày
# → etp.bc_ad_ngay; chiều của ad (camp, người, team, miền, landing, phim, tk QC, Page, pixel…) → etp.bc_ad (trigger ghi lịch sử đổi vào etp.bc_ad_doi). Tỉ lệ ở view etp.bc_v.
BC_M = ["cost", "revenue", "supply_conversion_value", "supply_conversions", "conversions", "supply_impressions", "supply_clicks", "traffics", "page_views",
        "ad_requests", "impressions", "conversions_rt", "clicks", "error_count", "all_traffic", "pre_revenue", "chn_revenue"]
BC_TIEN = {"cost", "revenue", "supply_conversion_value", "pre_revenue", "chn_revenue"}
# chiều: group_by gom ĐỦ id chiều (gom ad_id trần trả 502); một ad có thể ra vài dòng (miền con pre* / chn*, Page "Unknown Page", đổi content type) → gộp ở bc_chieu
BC_G = ["ad_id", "ad_group_id", "campaign_id", "user_id", "team_id", "workspace_id", "traffic_source", "domain", "sub_domain", "landing_page_id", "content_group_id", "content_type_id",
        "tag", "content_creator_id", "bm_supply_id", "account_supply_id", "page_fb_id", "pixel_id"]
BC_D = {"ad_external_id": "text", "ad_name": "text", "ad_status": "text", "ad_delivery": "text", "ad_group_id": "bigint", "ad_group_name": "text",
        "campaign_id": "bigint", "campaign_name": "text", "external_campaign_id": "text", "campaign_link": "text", "daily_budget": "numeric", "campaign_source_status": "text",
        "campaign_delivery": "text", "active_day": "int", "external_account_id": "text", "user_id": "int", "user_email": "text", "user_username": "text", "team_id": "int",
        "team_name": "text", "workspace_id": "int", "workspace_name": "text", "traffic_source": "text", "domain": "text", "sub_domain": "text", "landing_page_id": "bigint",
        "content_group_id": "bigint", "content_group_name": "text", "content_source": "text", "content_source_url": "text", "content_type_id": "int", "content_type_name": "text",
        "tag": "text", "content_creator_id": "int", "content_creator_username": "text", "bm_supply_id": "text", "account_supply_id": "text", "account_supply_name": "text",
        "page_fb_id": "text", "page_fb_name": "text", "pixel_id": "text", "pixel_name": "text"}
BC_KEM = {"external_campaign_id", "campaign_link", "external_account_id"}
BC_TU = "2026-10-19"   # mốc kho (cùng so_ngay)

def _bc_gt(v, t):
    """giá trị report → kiểu cột; rỗng / 'Unknown …' / id 0 = không có (None)"""
    if v is None or (isinstance(v, str) and (not v.strip() or v.startswith("Unknown"))): return None
    try:
        if t in ("int", "bigint"): v = int(float(v)); return v or None
        if t == "numeric": return float(v)
    except (TypeError, ValueError): return None
    return str(v)

def bc_ngay_ad(camp, tu, den):
    """fact ad × nước × ngày (một lượt gọi report, cổng chia theo ngày / giờ / lô camp) → list dict cho etp.bc_ad_ngay"""
    g = {}
    for x in EA.doc_het("/api/v1/report", {"columns": ["ad_id", "geo", "date"] + BC_M, "group_by": ["ad_id", "geo", "date"], "filters": {"campaign_id": camp},
                                           "metric_conditions": [], "date_from": tu, "date_to": den}, 180)["rows"]:
        m = re.match(r"\(([A-Z]{2})\)", str(x.get("geo") or ""))
        k = (str(x.get("report_date") or x.get("date"))[:10], int(x.get("ad_id") or 0), str(x.get("country_code") or (m.group(1) if m else "") or ""))
        e = g.setdefault(k, [0.0] * len(BC_M))
        for i, c in enumerate(BC_M): e[i] += float(x.get(c) or 0)
    return [{"ngay": d, "ad_id": a, "geo": n, **{c: (round(v[i], 6) if c in BC_TIEN else int(v[i])) for i, c in enumerate(BC_M)}} for (d, a, n), v in g.items()]

def bc_chieu(camp, tu, den):
    """chiều của ad: các dòng của một ad xếp theo (ngày, chi) — dòng gần nhất / chi nhiều nhất thắng từng cột, bỏ giá trị rỗng; sub_domains = mọi miền con"""
    by = {}
    # external_campaign_id / campaign_link / external_account_id: report tự trả kèm mọi dòng, xin trong columns thì 403 "column not allowed"
    for x in EA.doc_het("/api/v1/report", {"columns": [c for c in BC_D if c not in BC_KEM] + ["ad_id", "cost"], "group_by": BC_G + ["date"], "filters": {"campaign_id": camp},
                                           "metric_conditions": [], "date_from": tu, "date_to": den}, 180)["rows"]:
        if x.get("ad_id"): by.setdefault(int(x["ad_id"]), []).append(x)
    out = []
    for a, ds in by.items():
        ds.sort(key=lambda x: (str(x.get("report_date") or x.get("date"))[:10], float(x.get("cost") or 0)))
        r = {"ad_id": a, **{c: None for c in BC_D}}
        for x in ds:
            for c, t in BC_D.items():
                v = _bc_gt(x.get(c), t)
                if v is not None: r[c] = v
        ngay = [str(x.get("report_date") or x.get("date"))[:10] for x in ds]
        r.update(nha=str(r["external_account_id"] or "") in EA.EXT, ngay_dau=min(ngay), ngay_cuoi=max(ngay),
                 sub_domains=sorted({x["sub_domain"] for x in ds if _bc_gt(x.get("sub_domain"), "text")}))
        out.append(r)
    return out

def bc_ghi(camp, tu, den):
    """kéo + ghi fact và chiều cho [tu, den]; trả (số dòng fact, số ad). Lấp ngược (ngày cũ) không đè chiều mới: trigger 0462 giữ chiều khi ngay_cuoi mới < cũ"""
    f = bc_ngay_ad(camp, tu, den)
    n = sum(ghi("bc_ad_ngay", f[i:i + 5000], ["ngay", "ad_id", "geo"], {"ngay": "date", "ad_id": "bigint", "geo": "text", **{c: ("numeric" if c in BC_TIEN else "int") for c in BC_M}})
            for i in range(0, len(f), 5000))
    ch = bc_chieu(camp, tu, den)
    ghi("bc_ad", ch, ["ad_id"], {"ad_id": "bigint", **BC_D, "nha": "boolean", "ngay_dau": "date", "ngay_cuoi": "date", "sub_domains": "text[]"})
    return n, len(ch)

def kho_tho(nay, kq, loi):
    """KHO THÔ REPORT THEO AD (anh 23/11/2026 "kéo hết về", migration 0462): 3 ngày gần nhất ghi đè (số về trễ) + lấp ngược MỘT mẩu 2 ngày mỗi lượt về 19/10.
    CHẠY NỀN song song từ sau bước camp (#1978 anh 29/11/2026 "Data update trễ quá"): chạy tuần tự nó ăn 340–430 s (38 nghìn dòng / 3 ngày, Ethopex chậm buổi tối),
    cộng camp ~200 s là chạm trần 900 s trước dòng ghi `xong` → systemd giết mọi lượt từ 13:24 UTC, trang đứng "2h". Chỉ NƯỚC GIAO đọc kho này — chạy ngay sau nó trong cùng luồng nền.
    Mẩu lấp ngược bỏ khi lượt không còn đủ giờ (con_lai), lượt sau lấp tiếp."""
    try:
        camp_bc = sorted(int(c["id"]) for c in EA.ds_tat_ca())   # lọc đủ camp (nhà + ngoài) để cổng chia lô camp khi một ngày > 10.000 dòng
        kq["so_dong_bc_ad"], kq["so_ad_bc"] = bc_ghi(camp_bc, (nay - dt.timedelta(days=3)).isoformat(), nay.isoformat())
        dau = q("select min(ngay) from etp.bc_ad_ngay")
        if dau and dau > BC_TU and con_lai() > 420:
            den_l = dt.date.fromisoformat(dau) - dt.timedelta(days=1)
            tu_l = max(dt.date.fromisoformat(BC_TU), den_l - dt.timedelta(days=1))
            n, _ = bc_ghi(camp_bc, tu_l.isoformat(), den_l.isoformat()); kq["so_dong_bc_ad"] += n
            print(f"bc_ad lấp ngược {tu_l}..{den_l}: {n} dòng")
        print(f"bc_ad: {kq['so_dong_bc_ad']} dòng ad × nước × ngày, {kq['so_ad_bc']} ad")
    except Exception as e: loi.append(f"bc_ad: {e}")
    moc('KHO THÔ xong (chạy nền) → NƯỚC GIAO THẬT của camp, 7 ngày gần nhất')
    # ── NƯỚC GIAO THẬT của camp, 7 ngày gần nhất (anh 29/10/2026 "các camp hãy thêm icon quốc gia target"): camp đều nhắm cùng 39 nước, nước GIAO mới cho biết
    # camp chạy ở đâu → etp.camp_nuoc (camp nhà × nước: chi / thu 8 ngày), ghi đè cả bảng mỗi lượt.
    # TÍNH TỪ KHO THÔ etp.bc_ad_ngay (ad × nước × ngày, ngay trên) — KHÔNG gọi lại report (23/11/2026: lệnh report 8 ngày campaign × geo × date cổng chia
    # theo ngày rồi lô camp ngốn > 7 phút, đẩy etp-dong-bo quá trần 900 s, systemd giết mọi lượt từ 12:24; đối chiếu kho: 7.603 dòng / chi $2.799 so với 7.581 / $2.793)
    # Chạy NGAY SAU kho thô trong luồng nền (#1978): để cuối lượt thì đề xuất bậc team (mỗi giờ, 4–7 phút) đẩy lượt chạm trần và systemd giết trước khi tới đây.
    try:
        kq["so_dong_nuoc"] = int(q("""begin;
            create temp table m on commit drop as select a.campaign_id::int camp_id, n.geo, round(sum(n.cost), 4) chi, round(sum(n.revenue), 4) thu
                from etp.bc_ad_ngay n join etp.bc_ad a using (ad_id)
               where n.ngay >= current_date - 7 and n.geo <> '' and a.campaign_id in (select camp_id from etp.camp)
               group by 1, 2 having sum(n.cost) <> 0 or sum(n.revenue) <> 0;
            delete from etp.camp_nuoc where exists (select 1 from m);
            insert into etp.camp_nuoc (camp_id, geo, chi, thu) select camp_id, geo, chi, thu from m;
            select count(*) from m;
            commit;""").strip() or 0)
    except Exception as e: loi.append(f"camp_nuoc: {e}")
    moc('NƯỚC GIAO xong (chạy nền)')

import hau_kiem as HK   # hậu kiểm cửa API (anh 18/11/2026) — chụp kho / so sổ etp.cua
import so_dang as DG   # SỔ DẠNG một nơi (apps/web/src/lib/etp-dang.json) — dạng đọc từ tên camp: DG.theo_ten (nhãn dài khớp trước)
def ghi_luot(lan, kq, loi):
    """dấu lượt etp.dong_bo: `xong` = lúc số camp / ngày / giờ đã vào kho (ghi một lần, lần sau giữ) + lỗi + đếm (ghi lại được)"""
    l_ = "; ".join(loi)[:1000].replace("$L$", "")
    q(f"update etp.dong_bo set xong = coalesce(xong, now()), so_camp = {kq['so_camp']}, so_chi_tiet = {kq['so_chi_tiet']}, so_dong_ngay = {kq['so_dong_ngay']}, loi = {('$L$' + l_ + '$L$') if loi else 'null'} where lan = {lan}")

def main():
    day_du = "--day-du" in sys.argv
    lan = q("insert into etp.dong_bo default values returning lan"); loi = []; kq = {"so_camp": 0, "so_chi_tiet": 0, "so_dong_ngay": 0}
    hk_cu = hk_ds = None   # hậu kiểm cửa (hau_kiem.py): chụp kho giữa lượt, so cuối lượt
    nay = dt.datetime.now(dt.timezone.utc).date(); t0 = time.time()
    if not GIA_HAN.get("ok"): loi.append(f"tự gia hạn token Ethopex hỏng: {GIA_HAN.get('loi')} — token Nhà hết hạn {(TOKEN.get('nha_het') or '?')[:16]} UTC")
    if TOKEN.get("nguon") in ("het", "?"): loi.append(f"token Ethopex: không còn token dùng được ({TOKEN.get('loi')}) — etp2 bấm 🔑 Sửa token")
    # DỊCH SẴN chữ thẻ creative chạy SONG SONG từ đầu lượt (23/11/2026): đặt cuối lượt thì không bao giờ tới lượt — các bước gọi Ethopex (camp ~220 s,
    # kho thô ~170 s, trang phim ~290 s) đã ăn hết trần 900 s, systemd giết lượt ở 900 s nên etp.dich_cr trống mãi. Chỉ đọc kho lượt trước + gọi AI,
    # không đụng Ethopex; --han 600 để xong trước trần, dấu dịch ghi trước hạn. Cuối lượt chờ nốt (xem 'DỊCH SẴN chữ thẻ creative').
    # dich-truoc.mts nằm ở repo etp2 riêng (27/11/2026) → chạy bằng tsx + cwd của repo đó (goc_etp2.py)
    try:
        from goc_etp2 import tep as _tep_etp2, GOC as _goc
        DICH = subprocess.Popen([_tep_etp2("node_modules", ".bin", "tsx"), _tep_etp2("scripts", "dich-truoc.mts"), "--so", "80", "--han", "600"],
                                stdout=(_dich_ra := tempfile.TemporaryFile("w+")), stderr=subprocess.STDOUT, text=True, cwd=_goc)
    except Exception as e: DICH = None; print(f"dich-truoc: {e}")
    moc('LỊCH GIỜ')
    # ── LỊCH GIỜ (anh 25/10/2026): bật / tắt camp theo thể loại × khung giờ VN — chạy ĐẦU lượt cho đúng giờ (lượt đồng bộ dài vài phút); lỗi không chặn đồng bộ
    try:
        r = subprocess.run(["python3", os.path.join(os.path.dirname(os.path.abspath(__file__)), "lich-gio.py")], capture_output=True, text=True, timeout=300)
        print((r.stdout or "").strip()[-300:]); r.stderr.strip() and loi.append(f"lich_gio: {r.stderr.strip()[-200:]}")
    except Exception as e: loi.append(f"lich_gio: {e}")
    moc('SỔ LUẬT CHUNG → etp.bang_luat')
    # ── SỔ LUẬT CHUNG → etp.bang_luat (một bản chép, ghi đè mỗi lượt): view kho bài viết etp.bai_viet_v đọc ngưỡng mốc ở đây, không tự đặt ngưỡng (0454)
    try:
        _bl = json.dumps(json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "web", "src", "lib", "etp-bang-luat.json"))))
        q(f"insert into etp.bang_luat (id, gia_tri) values (1, $J${_bl}$J$::jsonb) on conflict (id) do update set gia_tri = excluded.gia_tri, luc = now() where etp.bang_luat.gia_tri is distinct from excluded.gia_tri")
    except Exception as e: loi.append(f"bang_luat: {e}")
    moc('camp')
    # ── camp
    try:
        # TÀI KHOẢN NHÀ / NGOÀI (anh 28/10/2026): danh sách đủ mọi trang (tối đa 1.000/trang); camp tài khoản nhà vào kho luật như cũ, camp tài khoản
        # khác htuan82 được xem → etp.camp_ngoai (chỉ để theo dõi / học, không luật nào đọc)
        tat_ca = EA.ds_tat_ca(); ds = [c for c in tat_ca if EA.la_nha(c)]; ngoai = [c for c in tat_ca if not EA.la_nha(c)]; kq["so_camp"] = len(ds)
        ghi("camp_ngoai", [{"camp_id": c["id"], "ten": re.sub(r"^\d+:\s*", "", c.get("name", "")), "ad_account_id": c.get("ad_account_id"), "trang_thai": c.get("state"),
                            "ngan_sach": c.get("budget_daily"), "tao": c.get("created_at"), "cap_nhat_etp": c.get("updated_at"), "chien_luoc": c.get("source_bidding_strategy")} for c in ngoai], ["camp_id"],
            {"camp_id": "int", "ten": "text", "ad_account_id": "bigint", "trang_thai": "text", "ngan_sach": "numeric", "tao": "timestamptz", "cap_nhat_etp": "timestamptz", "chien_luoc": "text"})   # chien_luoc → cột la_roas (0401): camp ROAS team không đặt tên vẫn nhận
        # PHIM / CREATIVE CỦA CAMP NGOÀI lấy từ AD của camp (chi tiết camp), không từ report: report trả nhóm nội dung riêng của team ("Unknown Content" #143938)
        # trong khi ad trỏ đúng phim (#67443 → 94344 Number One Nobody) — anh 28/10/2026. Chỉ camp mới / đổi / chưa có phim
        cu_n = {int(l.split("|")[0]): l.split("|", 1)[1] for l in q("select camp_id || '|' || coalesce(cap_nhat_etp::text, '') from etp.camp_ngoai where content_id is not null and creative_id is not null").splitlines() if l}
        # + LẤP NGƯỢC MIỀN (anh 23/11/2026 cột domain): camp chưa đọc miền — tối đa 300 camp / lượt, mới trước
        _idn = {c["id"] for c in ngoai}
        lap_n = set([x for x in (int(v) for v in q("select camp_id from etp.camp_ngoai where mien is null and trang_thai <> 'ARCHIVED' order by tao desc nulls last").split()) if x in _idn][:300])
        # + LẤP NGƯỢC MỨC ROAS (anh 18/12/2026): camp đội bid ROAS chưa đọc mức (roas_doc trống) — tối đa 300 camp / lượt, mới trước
        lap_n |= set([x for x in (int(v) for v in q("select camp_id from etp.camp_ngoai where roas_doc is null and chien_luoc = 'LOWEST_COST_WITH_MIN_ROAS' and trang_thai <> 'ARCHIVED' order by tao desc nulls last").split()) if x in _idn][:300])
        # + LẤP NGƯỢC MÃ BÀI (anh 18/12/2026 #153563 + "bài viết và like của chúng show ra được"): camp đội chưa đọc mã bài — chưa có creative (thừa hưởng creative qua bài)
        #   hoặc đang chạy (cột Bài post + ♥ tương tác) — tối đa 300 camp / lượt, mới trước
        lap_n |= set([x for x in (int(v) for v in q("select camp_id from etp.camp_ngoai where bai_viet is null and (coalesce(creative_id, 0) = 0 or trang_thai = 'ACTIVE') and trang_thai <> 'ARCHIVED' order by tao desc nulls last").split()) if x in _idn][:300])
        doi_n = [c for c in ngoai if c["id"] not in cu_n or c["id"] in lap_n or str(c.get("updated_at") or "")[:19] != (cu_n.get(c["id"]) or "")[:19].replace(" ", "T")]
        def ct_n(c):
            try: g = (EA.api(f"/api/v1/campaigns/{c['id']}").get("ad_groups") or [{}])[0]
            except Exception: return None
            a = (g.get("ads") or [{}])[0]
            sp = g.get("source_payload"); sp = json.loads(sp) if isinstance(sp, str) and sp.strip().startswith("{") else (sp or {})
            # mức ROAS Ad Set — cùng hàm _roas với camp nhà; payload rỗng thì không ghi đè mức cũ (r_ok = false)
            return {"id": c["id"], "ct": a.get("content_id"), "cr": a.get("creative_id"), "m": a.get("domain") or "", "r": _roas(sp), "r_ok": bool(sp), "b": a.get("effective_object_story_id") or None}
        with ThreadPoolExecutor(10) as ex: ad_n = [x for x in ex.map(ct_n, doi_n) if x]
        if ad_n:
            _an = json.dumps(ad_n)
            q(f"update etp.camp_ngoai n set content_id = coalesce(x.ct, n.content_id), creative_id = coalesce(x.cr, n.creative_id), roas = case when x.r_ok then x.r else n.roas end, roas_doc = case when x.r_ok then now() else n.roas_doc end, bai_viet = coalesce(x.b, n.bai_viet), mien = x.m from jsonb_to_recordset($J${_an}$J$::jsonb) as x(id int, ct int, cr int, m text, r numeric, r_ok boolean, b text) where n.camp_id = x.id")
        kq["chi_tiet_ngoai"] = len(ad_n)
        # BẢN DUP DÙNG LẠI BÀI CŨ (anh 18/12/2026 "Fix phim chưa có ảnh" #153563 "Dup by After Divorce…_215227_EN 4"): ad trả creative 0, tên không mang mã camp gốc
        # → thừa hưởng creative / phim từ camp (nhà hoặc đội) CÙNG mã bài post đã có creative
        q("""update etp.camp_ngoai n set creative_id = g.creative_id, content_id = case when coalesce(n.content_id, 0) = 0 then g.content_id else n.content_id end
               from (select distinct on (bai_viet) bai_viet, creative_id, content_id from (select bai_viet, creative_id, content_id from etp.camp union all select bai_viet, creative_id, content_id from etp.camp_ngoai) a
                     where bai_viet is not null and coalesce(creative_id, 0) > 0 order by bai_viet, creative_id) g
               where n.bai_viet = g.bai_viet and coalesce(n.creative_id, 0) = 0""")
        # BẢN NHÂN BẢN CỦA TEAM ("Dup by 68596 ROAS 1.1" · "…_D69655_ROAS1"): ad của bản dup Ethopex trả phim / creative rỗng hoặc 0 → cây phim dồn vào "#0"
        # (anh 31/10/2026 #1492 "sao ko bắt được tên phim các camp này"). Thừa hưởng từ camp gốc ghi trong tên — cùng mẫu gốc với cong.py _GOC_ID
        q("""update etp.camp_ngoai n set content_id = case when coalesce(n.content_id, 0) = 0 then g.content_id else n.content_id end,
                 creative_id = case when coalesce(n.creative_id, 0) = 0 then g.creative_id else n.creative_id end
               from (select camp_id, content_id, creative_id from etp.camp_ngoai union all select camp_id, content_id, creative_id from etp.camp) g
               where (coalesce(n.content_id, 0) = 0 or coalesce(n.creative_id, 0) = 0) and coalesce(g.content_id, 0) > 0
                 and g.camp_id = substring(lower(n.ten) from '(?:duplicate by|dup by|_d|[_\\s]by)[_\\s]*(\\d{5,})')::int""")
        # ↑ "[_\s]by" (#1916 27/11/2026 "sao ko có tên phim"): đội Sơn đặt "ROAS1.1_…-V3_D1_By 108635" — "_D1" không phải id gốc, id nằm sau "_By" → 4 camp dồn "#0"
        # #1576 (12/11/2026 "sao vẫn còn 29 cái chưa phân loại"): team đặt tên dup "…_D_85382" (gạch dưới sau D) → mẫu cũ "_d\s*" trượt; bản dup
        # không ghi id gốc ("…_V1_D3_Start-Today-12-11", "ROAS1.3_…_V1_D30", "…_x1_ROAS-1.2", "…_D2 (ROAS)") → Ethopex trả ad 0/0, camp mất creative
        # → dạng "Chưa rõ loại". Khớp theo TÊN GỐC: bỏ tiền tố ROAS, đuôi Start-Today / ROAS / _D<số ngắn>; chỉ gán khi mọi camp cùng tên gốc chung MỘT creative
        q(r"""with k as (select camp_id, content_id, creative_id, regexp_replace(regexp_replace(regexp_replace(ten, '^ROAS\s*[\d.]*_', '', 'i'),
                    '(_Start-Today-\d+-\d+|_ROAS-?[\d.]*|\s*\(ROAS\)|_D\d{1,3})+$', '', 'i'), '\s+$', '') goc_ten
                  from (select camp_id, content_id, creative_id, ten from etp.camp_ngoai union all select camp_id, content_id, creative_id, ten from etp.camp) a),
              g as (select goc_ten, min(content_id) content_id, min(creative_id) creative_id from k where coalesce(creative_id, 0) > 0 group by goc_ten having count(distinct creative_id) = 1)
            update etp.camp_ngoai n set content_id = case when coalesce(n.content_id, 0) = 0 then g.content_id else n.content_id end, creative_id = g.creative_id
              from k join g using (goc_ten) where k.camp_id = n.camp_id and coalesce(n.creative_id, 0) = 0 and length(g.goc_ten) >= 12""")
        # tài khoản → người dùng (report theo người trên etp.on.tc, anh 28/10/2026)
        try:
            ghi("tai_khoan", [{"ad_account_id": int(x["id"]), "nguoi_id": x.get("used_by_user_id"), "nguoi": x.get("used_by_user_name") or x.get("user_name") or None, "nha": int(x["id"]) in EA.TK,
                               "ten": x.get("display_name") or None, "ext": x.get("external_id") or None}   # ten / ext: ô TK của người trong đội (0424)
                              for x in (EA.doc_het("/api/v1/ad-accounts?page_size=500").get("data") or [])], ["ad_account_id"],
                {"ad_account_id": "bigint", "nguoi_id": "int", "nguoi": "text", "nha": "boolean", "ten": "text", "ext": "text"})
        except Exception as e: loi.append(f"tai_khoan: {e}")
        # TRẠNG THÁI + NGÂN SÁCH của MỌI camp từ danh sách mỗi lượt (26/10/2026: lệnh bật / tắt / đổi ngân sách qua API control KHÔNG đổi updated_at → camp không
        # vào nhánh "đổi" bên dưới, kho giữ ACTIVE cũ cho camp đã tắt; lượt lịch giờ 12h sẽ ghi camp vừa tắt theo T7 vào sổ lịch rồi 20h bật lại)
        # HẬU KIỂM CỬA (anh 18/11/2026, lớp 3): chụp kho TRƯỚC khi ghi trạng thái / ngân sách mới — cuối lượt so với sổ cửa etp.cua (apps/etp/hau_kiem.py)
        try: HK.dam_bao_bang(q); hk_cu = HK.chup(q); hk_ds = ds
        except Exception as e: loi.append(f"hau_kiem chụp: {e}")
        _tt = json.dumps([{"id": c["id"], "tt": c.get("state"), "ns": c.get("budget_daily"), "cl": c.get("source_bidding_strategy")} for c in ds])   # + chiến lược thầu (cột la_roas, 02/11/2026)
        q(f"""update etp.camp c set trang_thai = x.tt, ngan_sach = coalesce(x.ns, c.ngan_sach), chien_luoc = coalesce(x.cl, c.chien_luoc), cap_nhat = now() from jsonb_to_recordset($J${_tt}$J$::jsonb) as x(id int, tt text, ns numeric, cl text)
            where c.camp_id = x.id and (c.trang_thai is distinct from x.tt or (x.ns is not null and c.ngan_sach is distinct from x.ns) or (x.cl is not null and c.chien_luoc is distinct from x.cl))""")
        # SỔ TẮT (#1964): camp rời ACTIVE lượt này — bất kể ai tắt — vào etp.camp_tt (etp2 Logs ⏹ Tắt ngoài máy)
        try: kq["so_tat"] = HK.ghi_dong(q, hk_cu, ds) if hk_cu is not None else 0
        except Exception as e: loi.append(f"sổ tắt: {e}")
        # CAMP GỐC đọc từ TÊN cho MỌI camp mỗi lượt (không chỉ camp vừa đổi trên Ethopex): bản thang / nhân bản cũ đã có trước khi hàm nhận kiểu tên đó
        # vẫn được gắn đúng cây (29/10/2026: 40/41 bản thang trống camp gốc vì không đổi gì nên không được đọc lại chi tiết)
        _goc = json.dumps([{"id": c["id"], "g": EA.goc_tu_ten(c.get("name"))} for c in ds])
        q(f"""update etp.camp c set goc = x.g from jsonb_to_recordset($J${_goc}$J$::jsonb) as x(id int, g int) where c.camp_id = x.id and c.goc is distinct from x.g""")
        bo_tk = {int(v["tk"]): k for k, v in khoa("ethopex_bo_tk").items()}
        cu = {} if day_du else {int(l.split("|")[0]): l.split("|", 1)[1] for l in q("select camp_id || '|' || coalesce(cap_nhat_etp::text, '') from etp.camp").splitlines() if l}
        # + camp ACTIVE ≤ 3 ngày mà kho còn ghi giao ≠ ACTIVE: Ethopex KHÔNG đổi updated_at của camp khi nhóm QC được duyệt / tới giờ chạy (05/11/2026: 60 camp
        #   ACTIVE từ 08:29 mà kho đứng ADSET_PAUSED) → đọc lại chi tiết tới khi giao khớp thật
        cho = set() if day_du else {int(x) for x in q("select camp_id from etp.camp where trang_thai = 'ACTIVE' and giao is distinct from 'ACTIVE' and tao > now() - interval '3 days'").split()}
        # + LẤP NGƯỢC MÃ BÀI (kho bài viết, anh 20/11/2026) + MIỀN (cột domain, anh 23/11/2026): camp chưa từng đọc mã bài / miền — tối đa 150 camp / lượt, mới trước; chỉ camp còn trong danh sách
        _ids = {c["id"] for c in ds}
        lap = set() if day_du else set([x for x in (int(v) for v in q("select camp_id from etp.camp where bai_doc is null order by tao desc nulls last").split()) if x in _ids][:150]) \
            | set([x for x in (int(v) for v in q("select camp_id from etp.camp where mien is null order by tao desc nulls last").split()) if x in _ids][:150])
        doi = [c for c in ds if day_du or c["id"] not in cu or c["id"] in lap or c["id"] in cho or str(c.get("updated_at") or "")[:19] != (cu.get(c["id"]) or "")[:19].replace(" ", "T")]
        kq["so_lap_bai"] = len(lap)
        def ct(c):
            try: d = api(f"/api/v1/campaigns/{c['id']}")
            except Exception as e: return c, None
            return c, d
        rows = []; _luc = dt.datetime.now(dt.timezone.utc).isoformat()
        with ThreadPoolExecutor(10) as ex:
            for c, d in ex.map(ct, doi):
                # đọc chi tiết lỗi với camp ĐÃ có trong kho → BỎ dòng, lượt sau đọc lại (trước đây ghi đè creative / phim / ad / mã bài bằng trống);
                # camp mới vẫn vào kho bằng số của danh sách, bai_doc trống nên lượt sau đọc lại
                if not d and (day_du or c["id"] in cu): continue
                a = ((d or {}).get("ad_groups") or [{}])[0].get("ads", [{}])[0] if d else {}
                sp = ((d or {}).get("ad_groups") or [{}])[0].get("source_payload") if d else None
                sp = json.loads(sp) if isinstance(sp, str) and sp.strip().startswith("{") else (sp or {})
                goc = EA.goc_tu_ten(c.get("name"))   # nhân bản · bản thang · ROAS duplicate — một hàm chung (ethopex_api.goc_tu_ten)   # camp ROAS ★ … duplicate by <gốc>
                rows.append({"camp_id": c["id"], "ten": re.sub(r"^\d+:\s*", "", c.get("name", "")), "bo": bo_tk.get(int(c.get("ad_account_id") or 0)), "ad_account_id": c.get("ad_account_id"),
                             "trang_thai": c.get("state"), "giao": a.get("delivery_status"), "dong_bo": c.get("sync_status"), "ngan_sach": c.get("budget_daily"),
                             "creative_id": a.get("creative_id"), "content_id": a.get("content_id"), "ad_id": a.get("id"), "goc": goc,
                             "lich": sp.get("start_time"), "loi": (a.get("error") or c.get("error") or None), "tao": c.get("created_at"), "cap_nhat_etp": c.get("updated_at"),
                             "roas": _roas(sp), "chien_luoc": (d or {}).get("campaign", {}).get("source_bidding_strategy") or c.get("source_bidding_strategy"),
                             "bai_viet": a.get("effective_object_story_id") or None, "bai_doc": _luc if d else None,
                             "mien": (a.get("domain") or "") if d else None})   # miền trang đích của ad (cột Miền trên etp2, 0462)   # mã bài "<fb page>_<post>" → kho bài viết etp.bai_viet_v (0454)
        kq["so_chi_tiet"] = ghi("camp", rows, ["camp_id"], {"camp_id": "int", "ten": "text", "bo": "text", "ad_account_id": "bigint", "trang_thai": "text", "giao": "text", "dong_bo": "text",
            "ngan_sach": "numeric", "creative_id": "int", "content_id": "int", "ad_id": "int", "goc": "int", "lich": "timestamptz", "loi": "text", "tao": "timestamptz", "cap_nhat_etp": "timestamptz", "roas": "numeric", "chien_luoc": "text",
            "bai_viet": "text", "bai_doc": "timestamptz", "mien": "text"})
        # camp ROAS chạy BÀI ĐĂNG CŨ: ad không mang content/creative → nhận phim của camp gốc (cây camp + số theo phim trên etp.on.tc)
        # LEO CẢ CHUỖI GỐC (#1916 anh 27/11/2026 "sao ko có tên phim", camp 112101 → 110959 → 110497): bản nhân của bản nhân — Ethopex trả phim 0 cho MỌI đời,
        # lượt nào cũng ghi lại 0; câu cập nhật một tầng đọc ảnh chụp trước câu lệnh nên đời cháu thấy cha còn 0 → cây camp mãi "#0". Leo tới tổ tiên gần nhất có phim (≤ 12 đời)
        q("""with recursive t as (select camp_id, goc, content_id, 0 as sau from etp.camp where coalesce(content_id, 0) = 0 and goc is not null
                 union all select t.camp_id, g.goc, g.content_id, t.sau + 1 from t join (select camp_id, goc, content_id from etp.camp
                   -- gốc là camp ĐỘI (kho etp.camp_ngoai — anh 02/12/2026 "sao lại thiếu tên phim": 40 camp nhân bản bài Đội nằm "#0"): đời cuối, không leo tiếp
                   union all select camp_id, null::int, content_id from etp.camp_ngoai) g on g.camp_id = t.goc where coalesce(t.content_id, 0) = 0 and t.sau < 12),
               x as (select distinct on (camp_id) camp_id, content_id from t where coalesce(content_id, 0) <> 0 order by camp_id, sau)
             update etp.camp c set content_id = x.content_id from x where c.camp_id = x.camp_id and coalesce(c.content_id, 0) = 0""")
        # MÃ CREATIVE cũng vậy (anh 01/12/2026 soi ★ ROAS: 317 camp nhà mang creative 0 — không chấm được theo dạng creative): tên camp ghi "cr moi #<mã>" thì lấy
        # mã đó (chỉ khi mã có trong kho và đúng phim của camp); còn lại leo chuỗi gốc như phim. Gốc đời đầu cũng 0 (bài đăng cũ từ trước khi có kho) thì để nguyên 0
        q(r"""update etp.camp c set creative_id = r.creative_id from etp.creative r
               where coalesce(c.creative_id, 0) = 0 and r.creative_id = (regexp_match(c.ten, 'cr moi #(\d+)'))[1]::int and r.content_id = c.content_id""")
        q("""with recursive t as (select camp_id, goc, creative_id, 0 as sau from etp.camp where coalesce(creative_id, 0) = 0 and goc is not null
                 union all select t.camp_id, g.goc, g.creative_id, t.sau + 1 from t join (select camp_id, goc, creative_id from etp.camp
                   -- gốc là camp ĐỘI (etp.camp_ngoai — #2020 anh 03/12/2026 "Thiếu Creative": 41 camp nhân bản bài Đội ô creative trống, cùng lỗ với phim ở trên)
                   union all select camp_id, null::int, creative_id from etp.camp_ngoai) g on g.camp_id = t.goc where coalesce(t.creative_id, 0) = 0 and t.sau < 12),
               x as (select distinct on (camp_id) camp_id, creative_id from t where coalesce(creative_id, 0) <> 0 order by camp_id, sau)
             update etp.camp c set creative_id = x.creative_id from x where c.camp_id = x.camp_id and coalesce(c.creative_id, 0) = 0""")
    except Exception as e: loi.append(f"camp: {e}")
    moc('KHO THÔ REPORT THEO AD (bắt đầu chạy nền)')
    KT = ThreadPoolExecutor(1); kt = KT.submit(kho_tho, nay, kq, loi)   # chờ ở NƯỚC GIAO cuối lượt (xem kho_tho)
    moc('MÁY QUÉT PHIM CẤM')
    # ── MÁY QUÉT PHIM CẤM (anh 20/11/2026 01:10 "phim cấm là ko đc bật — tắt, xoá mọi thứ ngay"): ngay sau khi đồng bộ camp (trạng thái mới nhất) —
    # camp NHÀ phim trong sổ ethopex_phim_cam đang ACTIVE / còn lịch bật → tắt ngay (cả ★ ROAS), huỷ dòng phim / việc chờ của phim cấm; có gì thì MỘT tin Telegram. Không đụng camp đội.
    try:
        r = subprocess.run(["python3", os.path.join(os.path.dirname(os.path.abspath(__file__)), "cong.py"), "--don-phim-cam"], capture_output=True, text=True, timeout=420)
        print("phim cấm:", (r.stdout or "").strip()[-300:]); (r.returncode or r.stderr.strip()) and loi.append(f"phim_cam_quet: {(r.stderr or r.stdout).strip()[-200:]}")
    except Exception as e: loi.append(f"phim_cam_quet: {e}")
    moc('SỔ DẠNG')
    # ── SỔ DẠNG (anh 08/11/2026 "ko bị khai thừa ở nhiều nơi"): lưới apps/etp/kiem-so-dang.mjs mỗi lượt — có bảng dạng tự khai / sổ lệch → cảnh báo Telegram (một lần mỗi nội dung)
    try:
        r = subprocess.run(["node", os.path.join(os.path.dirname(os.path.abspath(__file__)), "kiem-so-dang.mjs")], capture_output=True, text=True, timeout=60)
        if r.returncode:
            nd = (r.stderr or r.stdout).strip()[:1500]
            q(f"""insert into etp.canh_bao (loai, khoa, muc, noi_dung) select 'so_dang', 'so_dang:' || md5($N${nd}$N$), 'do', $N$Sổ dạng creative lệch / có bảng dạng tự khai:\n{nd}$N$
                  where not exists (select 1 from etp.canh_bao where khoa = 'so_dang:' || md5($N${nd}$N$))""")
    except Exception as e: loi.append(f"so_dang: {e}")
    moc('SỔ MẪU')
    # ── SỔ MẪU (anh 19/11/2026 "Ko còn creative tự do nữa"): so_mau.py --tu-kiem mỗi lượt — dạng có dòng phim mà chưa có công thức (máy dòng phim sẽ bị chặn
    # ở bước tải creative), hay có tệp mới gọi thẳng bulk-jobs ngoài cổng len-creative.py → cảnh báo Telegram (một lần mỗi nội dung)
    try:
        r = subprocess.run(["python3", os.path.join(os.path.dirname(os.path.abspath(__file__)), "so_mau.py"), "--tu-kiem"], capture_output=True, text=True, timeout=60)
        if r.returncode:
            nd = (r.stderr or r.stdout).strip()[:1500]
            q(f"""insert into etp.canh_bao (loai, khoa, muc, noi_dung) select 'so_mau', 'so_mau:' || md5($N${nd}$N$), 'do', $N$Sổ mẫu creative: có đường lên creative không theo mẫu:\n{nd}$N$
                  where not exists (select 1 from etp.canh_bao where khoa = 'so_mau:' || md5($N${nd}$N$))""")
    except Exception as e: loi.append(f"so_mau: {e}")
    # CPM THEO NƯỚC (anh 11/11/2026 "thông tin đúng hơn"): report chiều geo — 04/11 → 10/11 CPM chung +29% nhưng CPM Mỹ chỉ +13%, phần còn lại là tỉ trọng chi Mỹ
    # 78% → 86% (Mỹ đắt nhất, Tây Ban Nha $4,6). Ghi 8 nước chi nhiều nhất mỗi ngày vào cpm_ngay[ngày].nuoc {mã nước: {chi, cpm, roi}} — widget Thị trường etp2 đọc.
    def cpm_nuoc(ngay):
        nc = {}
        for x in EA.api("/api/v1/report", {"columns": ["geo", "campaign_name", "cost", "supply_impressions", "revenue"], "filters": {}, "metric_conditions": [], "limit": 20000, "page": 1,
                                          "page_size": 20000, "date_from": ngay, "date_to": ngay}).get("rows") or []:
            if not int(x.get("campaign_id") or 0): continue   # dòng tổng
            v = nc.setdefault(x.get("country_code") or str(x.get("geo") or "?")[1:3], [0.0, 0.0, 0.0])
            v[0] += float(x.get("cost") or 0); v[1] += float(x.get("supply_impressions") or 0); v[2] += float(x.get("revenue") or 0)
        return {k: {"chi": round(v[0], 2), "cpm": round(v[0] / v[1] * 1000, 2) if v[1] else None, "roi": round((v[2] - v[0]) / v[0] * 100) if v[0] else None}
                for k, v in sorted(nc.items(), key=lambda z: -z[1][0])[:8] if v[0] > 0}
    moc('CPM NGÀY')
    # ── CPM NGÀY (anh 08/11/2026 plan mùa lễ Mỹ 27/11–05/01, tiến độ E05 bước 1): report Ethopex có cost + supply_impressions (cpm của report = cost / supply_impressions × 1000;
    # cột "impressions" là số khác, nhỏ hơn nhiều) → etp.cau_hinh 'cpm_ngay' {ngày UTC: {chi, cpm, cpc, roi}} cho hôm qua + hôm nay mỗi lượt.
    # Hôm qua đã khép mà CPM > 130% trung bình 7 ngày trước đó → etp.canh_bao 'cpm' (Telegram, một lần mỗi ngày). Mốc 08/11: CPM ~15–16 (đỉnh 25,3 ngày 23/10).
    try:
        import datetime as _dt
        so = json.loads(q("select coalesce((select gia_tri::text from etp.cau_hinh where khoa = 'cpm_ngay'), '{}')") or "{}")
        hn = _dt.datetime.now(_dt.timezone.utc).date()
        for d_ in (hn - _dt.timedelta(days=1), hn):
            rw = EA.api("/api/v1/report", {"columns": ["campaign_name", "cost", "revenue", "supply_impressions", "clicks"], "filters": {}, "metric_conditions": [], "limit": 5000, "page": 1,
                                            "page_size": 5000, "date_from": d_.isoformat(), "date_to": d_.isoformat()}).get("rows") or []
            c_ = sum(float(x.get("cost") or 0) for x in rw); i_ = sum(float(x.get("supply_impressions") or 0) for x in rw); k_ = sum(float(x.get("clicks") or 0) for x in rw); v_ = sum(float(x.get("revenue") or 0) for x in rw)
            if c_: so[d_.isoformat()] = {"chi": round(c_, 2), "cpm": round(c_ / i_ * 1000, 2) if i_ else None, "cpc": round(c_ / k_, 3) if k_ else None, "roi": round((v_ - c_) / c_ * 100)}
            if c_:
                try: so[d_.isoformat()]["nuoc"] = cpm_nuoc(d_.isoformat())
                except Exception as e: loi.append(f"cpm_nuoc {d_}: {e}")
        q(f"insert into etp.cau_hinh (khoa, gia_tri) values ('cpm_ngay', $J${json.dumps(so)}$J$::jsonb) on conflict (khoa) do update set gia_tri = excluded.gia_tri, luc = now()")
        hq = (hn - _dt.timedelta(days=1)).isoformat(); nen = [so[k]["cpm"] for k in sorted(so) if k < hq and so[k].get("cpm")][-7:]
        if so.get(hq, {}).get("cpm") and len(nen) >= 5 and so[hq]["cpm"] > 1.3 * sum(nen) / len(nen):
            tb = sum(nen) / len(nen)
            q(f"""insert into etp.canh_bao (loai, khoa, muc, noi_dung) select 'cpm', 'cpm:{hq}', 'vang', $N$CPM ngày {hq}: ${so[hq]['cpm']:.2f} = {so[hq]['cpm'] / tb * 100:.0f}% trung bình 7 ngày (${tb:.2f}) · ROI {so[hq]['roi']}% · chi ${so[hq]['chi']:.0f} — mùa lễ: xem nhánh A/B tiến độ E05$N$
                  where not exists (select 1 from etp.canh_bao where khoa = 'cpm:{hq}')""")
    except Exception as e: loi.append(f"cpm_ngay: {e}")
    moc('NHẬT KÝ DỰ ĐOÁN CPM')
    # ── NHẬT KÝ DỰ ĐOÁN CPM (apps/etp/du_doan_cpm.py, anh 11/11/2026 "log cụ thể xem dự đoán so với thực tế"): 13:00 VN chụp dự đoán 15 ngày — widget Thị trường đối chiếu
    try:
        import du_doan_cpm as DD; kq["du_doan_cpm"] = DD.chay(q)
    except Exception as e: loi.append(f"du_doan_cpm: {e}")
    moc('GIÁ ADSENSE')
    # ── GIÁ ADSENSE (apps/etp/gia_adsense.py, anh 12/11/2026): Impression RPM / Fill theo nước → etp.cau_hinh.rpm_ngay + hệ số giá he_so_rpm (bù giá luật cắt camp mới). Hoãn tăng đã bỏ 13/11/2026
    try:
        import gia_adsense as GA; kq["gia_adsense"] = GA.chay(q)
    except Exception as e: loi.append(f"gia_adsense: {e}")
    moc('HÀNG ĐỢI PHIẾU LÊN CAMP')
    # ── HÀNG ĐỢI PHIẾU (apps/etp/hang_phieu.py, card #1931 anh 28/11/2026 "Phải tự cho vào hàng đợi"): phiếu 'xep' tự khởi dựng khi phiếu trước cùng phim + dạng xong
    try:
        import hang_phieu as HP; kq["hang_phieu"] = HP.chay(q)
    except Exception as e: loi.append(f"hang_phieu: {e}")
    moc('TRẦN CAMP MỚI THEO LÃI + 3 CHỐT CHẶN')
    # ── TRẦN CAMP MỚI THEO LÃI + 3 CHỐT CHẶN (apps/etp/tran_len.py, anh 11/11/2026 "tăng theo lãi trước đó … đi từ dưới lên"): TRƯỚC mùa lễ — mua_le lấy số này làm trần gốc
    try:
        import tran_len as TL; kq["tran_len"] = TL.chay(q)
    except Exception as e: loi.append(f"tran_len: {e}")
    moc('MÙA LỄ MỸ tự chạy')
    # ── MÙA LỄ MỸ tự chạy (apps/etp/mua_le.py — khoá tăng 25–30/11, nhánh A/B 26–30/11, sau Giáng sinh 26/12–05/01; Telegram chỉ báo)
    try:
        import mua_le as ML; kq["mua_le"] = ML.chay(q)
    except Exception as e: loi.append(f"mua_le: {e}")
    moc('HẸN ĐO')
    # ── HẸN ĐO (apps/etp/hen_do.py, anh 09/11/2026 "đến ngày mày tự check rồi báo cho tao biết kq"): tới ngày → đo trên số thật → Telegram; ngày thị trường xấu → báo
    try:
        import hen_do as HD; kq["hen_do"] = HD.chay(q)
    except Exception as e: loi.append(f"hen_do: {e}")
    moc('PHỐT META')
    # ── PHỐT META (anh 25/10/2026): ad bị Meta từ chối = một phốt gắn bộ tài khoản · tài khoản QC · Page → etp.phot + báo đỏ (Telegram qua etp.canh_bao)
    try:
        moi = q("""with bt as (select k bo, (v->>'page')::bigint page_id, v->>'ten' ten from xv_khoa_ngoai, jsonb_each(gia_tri) e(k, v) where ten = 'ethopex_bo_tk'),
            m as (insert into etp.phot (camp_id, ad_id, creative_id, content_id, bo, ad_account_id, page_id, nhom, ly_do)
              select c.camp_id, c.ad_id, c.creative_id, c.content_id, c.bo, c.ad_account_id, bt.page_id,
                case when c.loi ~* 'Sexual Exploitation|sexual violence' then 'cuong_ep' when c.loi ~* 'Solicitation|Sexually Explicit Language' then 'ga_gam' when c.loi ~* 'Nudity|Sexual' then 'khoa_than'
                     when c.loi ~* 'Violent|Graphic' then 'mau' when c.loi ~* 'Weapon|Dangerous' then 'vu_khi' when c.loi ~ '"Spam"' then 'spam' else 'khac' end, c.loi
              from etp.camp c left join bt on bt.bo = c.bo
              where (c.giao = 'DISAPPROVED' or c.loi ilike '%DISAPPROVED%') and c.creative_id is not null
              on conflict (camp_id, creative_id) do nothing returning camp_id, creative_id, bo, page_id, nhom)
            insert into etp.canh_bao (loai, khoa, muc, noi_dung)
              select 'phot', 'phot:' || m.camp_id || ':' || m.creative_id, 'do', 'Phốt Meta: bộ ' || coalesce(m.bo, '?') || coalesce(' (' || bt.ten || ')', '') || ' · Page ' || coalesce(m.page_id::text, '?') || ' · camp #' || m.camp_id
                || ' · creative #' || m.creative_id || ' · ' || case m.nhom when 'cuong_ep' then 'cưỡng ép / bạo lực tình dục' when 'khoa_than' then 'khoả thân / gợi dục' when 'ga_gam' then 'gạ gẫm / lời tình dục'
                when 'mau' then 'bạo lực / máu' when 'vu_khi' then 'vũ khí' when 'spam' then 'Spam (Page / tài khoản, không phải video)' else 'vi phạm khác' end
                || ' · bộ này đã ' || (select count(*) from etp.phot p where p.bo is not distinct from m.bo and p.luc > now() - interval '7 days') || ' phốt trong 7 ngày'
              from m left join bt on bt.bo = m.bo on conflict (khoa) do nothing returning 1""")
        kq["phot_moi"] = len([x for x in moi.splitlines() if x])
    except Exception as e: loi.append(f"phot: {e}")
    moc('số theo ngày')
    # ── số theo ngày (camp × ngày)
    try:
        # kéo lại từ đầu khi BẤT KỲ bảng nào chưa phủ từ đầu: trước 30/10 chỉ kiểm so_ngay → so_ngay_ngoai (tạo sau) mất 19–24/10, All time lệch Ethopex $2.258
        tu = "2026-10-19" if day_du or q("select bool_or(coalesce(d, '9999-01-01') > '2026-10-20') from (select min(ngay) d from etp.so_ngay union all select min(ngay) from etp.so_ngay_ngoai) x") == "t" else (nay - dt.timedelta(days=3)).isoformat()
        g, gn = {}, {}
        phim_ngoai = {}   # camp ngoài → (content_id, tên phim) cho cây phim theo người
        for x in bc(["campaign_name", "content_name", "date", "cost", "revenue"], ["campaign_name", "content_name", "date"], tu, nay.isoformat()):
            nha = str(x.get("external_account_id") or "") in EA.EXT
            if not nha and x.get("content_group_name") and x.get("content_group_name") != "Unknown Content": phim_ngoai[x["campaign_id"]] = x["content_group_name"]   # chỉ tên phim dự phòng (phim không có trong etp.phim)
            k = (x["campaign_id"], str(x["report_date"])[:10]); e = (g if nha else gn).setdefault(k, [0.0, 0.0])
            e[0] += float(x.get("cost") or 0); e[1] += float(x.get("revenue") or 0)
        kq["so_dong_ngay"] = ghi("so_ngay", [{"camp_id": c, "ngay": d, "chi": round(v[0], 4), "thu": round(v[1], 4)} for (c, d), v in g.items()], ["camp_id", "ngay"], {"camp_id": "int", "ngay": "date", "chi": "numeric", "thu": "numeric"})
        ghi("so_ngay_ngoai", [{"camp_id": c, "ngay": d, "chi": round(v[0], 4), "thu": round(v[1], 4)} for (c, d), v in gn.items()], ["camp_id", "ngay"], {"camp_id": "int", "ngay": "date", "chi": "numeric", "thu": "numeric"})
        if phim_ngoai:
            _pn = json.dumps([{"id": c, "ten": p} for c, p in phim_ngoai.items()], ensure_ascii=False).replace("$J$", "")
            q(f"update etp.camp_ngoai n set phim_ten = x.ten from jsonb_to_recordset($J${_pn}$J$::jsonb) as x(id int, ten text) where n.camp_id = x.id")
        # LƯỚI CUỐI CHO "#0" (anh 05/12/2026 #2064 "Fix film ko tên"): bản dup đội KHÔNG ghi id camp gốc ("Dup by Me humillaron…_110973_ES 2 1",
        # "Dup The Ticket_216059_EN 3 (1)") → ad Ethopex 0/0, hai bước theo camp gốc ở trên trượt. Phim vẫn có ở hai chỗ: tên camp theo khuôn đội
        # "<tên phim>_<id phim>_<NGÔN NGỮ>" và tên phim của report (phim_ten). Lấy id trong tên khi id đó là phim có thật và (nếu report có tên) cùng
        # tên; không có thì lấy theo phim_ten khi tên đó chỉ trỏ MỘT phim. Chỉ lấp phim, creative giữ nguyên (không đoán).
        q(r"""with p as (select content_id::int cid, ten from etp.thu_vien_phim union select content_id::int, ten from etp.phim where content_id is not null),
              u as (select lower(btrim(ten)) t, min(cid) cid from p where coalesce(ten, '') <> '' group by 1 having count(distinct cid) = 1),
              x as (select n.camp_id, coalesce(
                      (select p.cid from p where p.cid = substring(n.ten from '_(\d{5,})_[A-Za-z]{2}(?:[\s_(]|$)')::int
                         and (coalesce(n.phim_ten, '') = '' or lower(btrim(p.ten)) = lower(btrim(n.phim_ten))) limit 1),
                      (select u.cid from u where u.t = lower(btrim(n.phim_ten)))) cid
                    from etp.camp_ngoai n where coalesce(n.content_id, 0) = 0)
            update etp.camp_ngoai n set content_id = x.cid from x where x.camp_id = n.camp_id and x.cid is not null""")
        # ngân sách + trạng thái của camp cho NGÀY HÔM NAY (giá trị lượt cuối ngày thắng) — lịch sử cho chạy thử luật (bước 3c)
        # + ns_max / bat: ngân sách CAO NHẤT trong ngày lúc camp bật, camp có lúc nào bật (migration 0340 — cột ngân sách theo ngày trên etp.on.tc)
        q(f"insert into etp.so_ngay (camp_id, ngay, ngan_sach, trang_thai, ns_max, bat) select camp_id, '{nay.isoformat()}', ngan_sach, trang_thai, "
          f"case when trang_thai = 'ACTIVE' then ngan_sach end, coalesce(trang_thai, '') = 'ACTIVE' from etp.camp where trang_thai <> 'ARCHIVED' "
          f"on conflict (camp_id, ngay) do update set ngan_sach = excluded.ngan_sach, trang_thai = excluded.trang_thai, "
          f"ns_max = greatest(so_ngay.ns_max, excluded.ns_max), bat = so_ngay.bat or excluded.bat")
    except Exception as e: loi.append(f"so_ngay: {e}")
    moc('PHỄU camp × ngày')
    # ── PHỄU camp × ngày (đo điểm chạm creative, anh 28/10/2026) — bảng riêng etp.so_pheu, không đụng chi/thu ở trên; 3 ngày gần nhất ghi đè (số về trễ)
    try:
        tu_p = "2026-10-19" if day_du or q("select count(*) from etp.so_pheu") == "0" else (nay - dt.timedelta(days=3)).isoformat()
        # + page_views / ad_requests (anh 23/11/2026 "làm đi" — chẩn đoán trang phim vs Facebook, view etp.qc_camp_v): cùng lượt report, không thêm lượt gọi;
        # cột mới chưa có số 14 ngày gần nhất → lấp ngược 14 ngày một lần
        tu_14 = (nay - dt.timedelta(days=14)).isoformat()
        if tu_p > tu_14 and q(f"select count(*) from etp.so_pheu where ngay >= '{tu_14}' and luot_xem is not null") == "0": tu_p = tu_14
        cot_p = ["impressions", "clicks", "conversions", "supply_impressions", "supply_clicks", "supply_conversions", "supply_conversion_value", "page_views", "ad_requests"]
        gp = {}
        for x in bc(["campaign_name", "date"] + cot_p, ["campaign_name", "date"], tu_p, nay.isoformat()):
            if not x.get("campaign_id"): continue
            e = gp.setdefault((x["campaign_id"], str(x["report_date"])[:10]), [0.0] * len(cot_p))
            for i, c in enumerate(cot_p): e[i] += float(x.get(c) or 0)
        kq["so_dong_pheu"] = ghi("so_pheu", [{"camp_id": c, "ngay": d, "hien": int(v[0]), "nhap": int(v[1]), "chuyen": int(v[2]), "s_hien": int(v[3]), "s_nhap": int(v[4]), "s_chuyen": int(v[5]), "s_gt": round(v[6], 4),
                                                   "luot_xem": int(v[7]), "xin_qc": int(v[8])}
            for (c, d), v in gp.items()], ["camp_id", "ngay"], {"camp_id": "int", "ngay": "date", "hien": "int", "nhap": "int", "chuyen": "int", "s_hien": "int", "s_nhap": "int", "s_chuyen": "int", "s_gt": "numeric",
                                                              "luot_xem": "int", "xin_qc": "int"})
    except Exception as e: loi.append(f"so_pheu: {e}")
    # KHO THÔ REPORT THEO AD: đang chạy nền từ sau bước camp (kho_tho) · NƯỚC GIAO (đọc kho thô) chờ nó ở cuối lượt
    moc('số theo giờ')
    # ── số theo giờ (phim × giờ) hôm qua + hôm nay
    try:
        # CPM THEO GIỜ (anh 12/11/2026 duyệt "Lưu CPM", sau ngày cả chợ −23%: kho chỉ có chi / thu nên không tách được giá thầu Meta tăng hay người xem không nạp):
        # cùng lượt report phim × giờ, thêm supply_impressions (cột CPM của report Ethopex, xem CPM NGÀY ở trên) + clicks → etp.cpm_gio mỗi giờ × nhà / đội
        q("""create table if not exists etp.cpm_gio (ngay date not null, gio smallint not null, nha boolean not null, chi numeric not null default 0, thu numeric not null default 0,
               hien_thi numeric not null default 0, bam numeric not null default 0, cap_nhat timestamptz not null default now(), primary key (ngay, gio, nha))""")
        du_gio = day_du or q("select count(*) from etp.so_gio_camp") == "0" or q("select count(*) from etp.cpm_gio") == "0"   # bảng giờ mới / trống → nạp lại từ 20/10 một lần
        # + page_views / ad_requests / impressions AdSense theo phim × giờ (anh 23/11/2026): cột mới trống 14 ngày gần nhất → lấp ngược 14 ngày một lần
        lui_gio = 14 if not du_gio and q(f"select count(*) from etp.so_gio where ngay >= '{(nay - dt.timedelta(days=14)).isoformat()}' and xin_qc > 0") == "0" else 1
        for d in ([(nay - dt.timedelta(days=i)).isoformat() for i in range((nay - dt.date(2026, 10, 20)).days, -1, -1)] if du_gio else [(nay - dt.timedelta(days=i)).isoformat() for i in range(lui_gio, -1, -1)]):
            # tách nhà / ngoài theo tài khoản: report phim × giờ không mang tài khoản → nhóm thêm theo camp (dòng có external_account_id) rồi cộng lại theo phim × giờ
            gg = {True: {}, False: {}}; gc = {}; gm = {}
            for x in bc(["content_name", "hour", "campaign_name", "cost", "revenue", "supply_impressions", "clicks", "page_views", "ad_requests", "impressions"], ["content_name", "hour", "campaign_name"], d, d):
                if x.get("campaign_id"):
                    e = gm.setdefault((str(x.get("external_account_id") or "") in EA.EXT, int(x["hour"])), [0.0, 0.0, 0.0, 0.0])
                    e[0] += float(x.get("cost") or 0); e[1] += float(x.get("revenue") or 0); e[2] += float(x.get("supply_impressions") or 0); e[3] += float(x.get("clicks") or 0)
                if x.get("campaign_id"):   # camp × giờ (biểu đồ diễn biến trong ngày trên ô ngày của Cây camp)
                    e = gc.setdefault((int(x["campaign_id"]), int(x["hour"])), [0.0, 0.0]); e[0] += float(x.get("cost") or 0); e[1] += float(x.get("revenue") or 0)
                if x.get("content_group_id") is None: continue
                e = gg[str(x.get("external_account_id") or "") in EA.EXT].setdefault((x["content_group_id"], int(x["hour"])), [0.0] * 5)
                for i, c in enumerate(("cost", "revenue", "page_views", "ad_requests", "impressions")): e[i] += float(x.get(c) or 0)
            q(f"update etp.so_gio set chi = 0, thu = 0, luot_xem = 0, xin_qc = 0, qc_hien = 0, cap_nhat = now() where ngay = '{d}'")   # số cũ của ngày này có thể lẫn tài khoản ngoài → tính lại từ đầu
            q(f"update etp.so_gio_camp set chi = 0, thu = 0, cap_nhat = now() where ngay = '{d}'")
            ghi("so_gio_camp", [{"camp_id": c, "ngay": d, "gio": h, "chi": round(v[0], 4), "thu": round(v[1], 4)} for (c, h), v in gc.items() if v[0] or v[1]],
                ["camp_id", "ngay", "gio"], {"camp_id": "bigint", "ngay": "date", "gio": "smallint", "chi": "numeric", "thu": "numeric"})
            ghi("cpm_gio", [{"ngay": d, "gio": h, "nha": n_, "chi": round(v[0], 4), "thu": round(v[1], 4), "hien_thi": v[2], "bam": v[3]} for (n_, h), v in gm.items() if any(v)],
                ["ngay", "gio", "nha"], {"ngay": "date", "gio": "smallint", "nha": "boolean", "chi": "numeric", "thu": "numeric", "hien_thi": "numeric", "bam": "numeric"})
            for nha, bang in ((True, "so_gio"), (False, "so_gio_ngoai")):
                ghi(bang, [{"content_id": c, "ngay": d, "gio": h, "chi": round(v[0], 4), "thu": round(v[1], 4), "luot_xem": int(v[2]), "xin_qc": int(v[3]), "qc_hien": int(v[4])} for (c, h), v in gg[nha].items()],
                    ["content_id", "ngay", "gio"], {"content_id": "int", "ngay": "date", "gio": "smallint", "chi": "numeric", "thu": "numeric", "luot_xem": "int", "xin_qc": "int", "qc_hien": "int"})
    except Exception as e: loi.append(f"so_gio: {e}")
    # ── CHỤP SỐ NHƯ MÁY THẤY (#2046, anh 04/12/2026 "Số đo cùng giờ phải tính đến việc data bên etho về trễ"): so_gio_camp vừa ghi đè bằng số đã về đủ,
    # nên hôm qua ≤ H giờ đủ doanh thu còn hôm nay thì chưa. Chụp số cộng dồn hôm nay từng camp lúc này → etp.chup_camp_gio (mỗi giờ UTC một hàng);
    # so cùng giờ (bảng Cây etp2, tu_van) đọc etp.so_cung_luc(ngay) = số ngày đó như máy thấy lúc cùng giờ-phút → cùng độ trễ với hôm nay.
    try:
        q("""insert into etp.chup_camp_gio (camp_id, ngay, gio, chi, thu, luc)
               select camp_id, ngay, extract(hour from now() at time zone 'UTC')::smallint, sum(chi), sum(thu), now() from etp.so_gio_camp
               where ngay = (now() at time zone 'UTC')::date group by camp_id, ngay having sum(chi) > 0 or sum(thu) > 0
             on conflict (camp_id, ngay, gio) do update set chi = excluded.chi, thu = excluded.thu, luc = excluded.luc""")
    except Exception as e: loi.append(f"chup_camp_gio: {e}")
    # ── SỐ ĐÃ VÀO KHO → GHI `xong` NGAY (#1978 anh 29/11/2026 "Data update trễ quá"): trang etp2 đọc độ tươi số (chip "Xm"), nút làm mới, canh-bao, lich-gio
    # đều coi lượt có `xong` mới nhất là số mới nhất. Trước đây `xong` ghi gần cuối, sau trang phim / thư viện / kho thô — lượt chạm trần 900 s là systemd giết
    # trước dòng đó, số đã vào kho mà trang vẫn đứng "2h". Cuối lượt chỉ cập nhật lại lỗi + đếm (ghi_luot).
    try: ghi_luot(lan, kq, loi); moc('ĐÃ GHI xong (số camp / ngày / giờ đã vào kho)')
    except Exception as e: loi.append(f"ghi xong: {e}")
    moc('CHỤP ĐÊM')
    # ── CHỤP ĐÊM (anh 18/11/2026, bước 1 — chỉ ghi sổ, không cắt camp): khung 0h–7h59 VN ghi một dòng etp.dem_chup = ROI cộng dồn camp nhà máy đang THẤY (apps/etp/dem_chup.py)
    try:
        import dem_chup as DC; kq["dem_chup"] = DC.chay(q)
    except Exception as e: loi.append(f"dem_chup: {e}")
    moc('LUẬT TỪ CẤM / CTA cho Worker chấm creati')
    # ── LUẬT TỪ CẤM / CTA cho Worker chấm creative (anh 25/10/2026: một nguồn — danh sách gốc ở kiem-thoai.py / cta_qc.py) → xv_khoa_ngoai['ethopex_mau_cam']
    try:
        import importlib.util as _iu
        _s = _iu.spec_from_file_location("kiem_thoai", os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "xuong-video", "scripts", "ethopex", "kiem-thoai.py"))
        _kt = _iu.module_from_spec(_s); _s.loader.exec_module(_kt)
        q("insert into xv_khoa_ngoai (ten, gia_tri) values ('ethopex_mau_cam', $J$" + json.dumps(_kt.mau_js(), ensure_ascii=False).replace("$J$", "") + "$J$::jsonb) "
          "on conflict (ten) do update set gia_tri = excluded.gia_tri, cap_nhat = now() where xv_khoa_ngoai.gia_tri is distinct from excluded.gia_tri")
    except Exception as e: loi.append(f"mau_cam: {e}")
    moc('phim + creative')
    # ── phim + creative (studio + spy)
    try:
        tl, ptk = khoa("ethopex_the_loai"), khoa("ethopex_phim_tk")
        ids = sorted({int(x) for x in q("select distinct content_id from etp.camp where content_id is not null union select distinct content_id from etp.camp_ngoai where content_id > 0").split()} | {int(i) for i in tl if i.isdigit()})   # + phim camp ngoài (tên phim cho report theo người, 28/10/2026)
        spy = {}
        for l in q(f"select id, coalesce(locale,''), coalesce(nguon,''), coalesce(url,''), coalesce(ten,'') from ethopex_content where id in ({','.join(map(str, ids)) or '0'})", SPY).splitlines():
            p = l.split("|", 4)
            if len(p) == 5: spy[int(p[0])] = p
        # phim chỉ team chạy, spy chưa có (31/10/2026: camp nhà lên creative team ra tên "phim 170158 … 0-0s") → tên đọc từ camp ngoài, sau spy / sổ thể loại
        ten_ngoai = {int(a): b for a, b in (l.split("|", 1) for l in q("select content_id, max(phim_ten) from etp.camp_ngoai where content_id > 0 and coalesce(phim_ten, '') <> '' group by 1").splitlines() if "|" in l)}
        # PHIM MỚI CHƯA CÓ THỂ LOẠI (anh 25/10/2026: "nhiều film không thuộc thể loại nào là vì sao?" — sổ chỉ cập nhật ở báo cáo thể loại sáng thứ Hai,
        # phim lên giữa tuần trống thể loại → lịch giờ xếp vào "chưa gắn"): đoán theo từ khoá trong tên (the-loai.py › doan, nguồn "tu"), ghi luôn vào sổ studio;
        # Claude / anh sửa bằng the-loai.py --gan <id>=<tl> (nguồn "claude", không bị ghi đè)
        thieu = {i: (spy.get(i) or [None] * 5)[4] for i in ids if str(i) not in tl and (spy.get(i) or [None] * 5)[4]}
        if thieu:
            import importlib.util as _iu
            _s = _iu.spec_from_file_location("the_loai", os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "xuong-video", "scripts", "ethopex", "the-loai.py")); _m = _iu.module_from_spec(_s); _s.loader.exec_module(_m)
            moi = {str(i): {"tl": _m.doan(t), "nguon": "tu", "ten": t} for i, t in thieu.items()}
            q("insert into xv_khoa_ngoai (ten, gia_tri) values ('ethopex_the_loai', '{}'::jsonb) on conflict (ten) do nothing")
            q(f"update xv_khoa_ngoai set gia_tri = $J${json.dumps(moi, ensure_ascii=False)}$J$::jsonb || gia_tri where ten = 'ethopex_the_loai'")   # bản có sẵn thắng
            tl = {**moi, **tl}
        # LINK PHIM DỰ PHÒNG (09/11/2026: 394 / 1002 phim Âu-Mỹ không có url từ spy → dòng PO / AT chết ở bước tải tập "expected str … not NoneType" / "không tải được
        # tập miễn phí", 29 dòng / 24 giờ): spy không có thì lấy link tập 1 còn sống của trang phim workspace (cùng netshort / reelshort / dramabox mà tai-tap.py đọc)
        tp_url = {int(a): b for a, b in (l.split("|", 1) for l in q("""select distinct on (ref_id) ref_id, redirect_url from etp.trang_phim
                  where redirect_url like 'http%' and link_ok is not false order by ref_id, sua desc""").splitlines() if "|" in l)}
        url_ = lambda i: (spy.get(i) or [None] * 4)[3] or tp_url.get(i)
        # #2157 (anh 14/12/2026 "Thêm tên phim đầy đủ"): phim nhập từ YouTube (Crawl, is_ref=0) không có ở spy / sổ thể loại / camp ngoài → etp.phim.ten trống,
        # cây camp etp2 hiện "#244575". Tên dự phòng: thư viện Ethopex etp.thu_vien_phim (nút Duyệt phim YT ghi ngay tên Etho), rồi tên video etp.phim_youtube
        ten_tv = {int(a): b for a, b in (l.split("|", 1) for l in q("""select content_id, regexp_replace(ten, '\\s+', ' ', 'g') from etp.thu_vien_phim where coalesce(ten, '') <> ''
                  union all select trung_etho, regexp_replace(ten, '\\s+', ' ', 'g') from etp.phim_youtube y where trung_etho is not null and coalesce(ten, '') <> ''
                    and not exists (select 1 from etp.thu_vien_phim v where v.content_id = y.trung_etho and coalesce(v.ten, '') <> '')""").splitlines() if "|" in l)}
        ghi("phim", [{"content_id": i, "ten": (spy.get(i) or [None] * 5)[4] or (tl.get(str(i)) or {}).get("ten") or ten_tv.get(i) or ten_ngoai.get(i), "locale": (spy.get(i) or [None, None])[1],
                      "nguon": (spy.get(i) or [None] * 3)[2] or (url_(i).split("/")[2].replace("www.", "").split(".")[0] if url_(i) and "//" in url_(i) else None),
                      "url": url_(i), "the_loai": (tl.get(str(i)) or {}).get("tl"), "the_loai_nguon": (tl.get(str(i)) or {}).get("nguon"), "bo": ptk.get(str(i))} for i in ids],
            ["content_id"], {"content_id": "int", "ten": "text", "locale": "text", "nguon": "text", "url": "text", "the_loai": "text", "the_loai_nguon": "text", "bo": "text"})
        # link dự phòng cho MỌI phim trong kho, không chỉ phim có camp (ids) — phim lộ trình mới chưa camp (vd 152214) cũng cần link tải tập
        q("""update etp.phim p set url = t.redirect_url, nguon = coalesce(p.nguon, split_part(replace(split_part(t.redirect_url, '/', 3), 'www.', ''), '.', 1))
             from (select distinct on (ref_id) ref_id, redirect_url from etp.trang_phim where redirect_url like 'http%' and link_ok is not false order by ref_id, sua desc) t
             where t.ref_id = p.content_id and coalesce(p.url, '') = ''""")
        # etp.creative dựng lại toàn bộ mỗi 10 phút: loại creative phải ghi vào xv_khoa_ngoai["ethopex_tu_choi"] (thay-tu-choi.py gop), UPDATE etp.creative.tu_choi bị xoá ở lượt sau (camp 108725 lên từ creative đã "loại" kiểu đó, 23/11/2026)
        # GOM DẤU LOẠI GHI THẲNG (anh 23/11/2026 "sửa cho triệt để"): ai UPDATE etp.creative.tu_choi mà không qua kho gốc thì trước khi dựng lại bảng, dấu đó được
        # chép vào xv_khoa_ngoai["ethopex_tu_choi"] (khoá đã có trong kho giữ nguyên) — không còn đường nào làm mất dấu loại sau 10 phút
        q("""update xv_khoa_ngoai set gia_tri = coalesce((select jsonb_object_agg(creative_id::text, jsonb_build_object('camp', null, 'ly_do', tu_choi, 'nguon', 'ghi thẳng etp.creative',
               'luc', to_char(now() at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD HH24:MI'))) from etp.creative where tu_choi is not null), '{}'::jsonb) || coalesce(gia_tri, '{}'::jsonb)
             where ten = 'ethopex_tu_choi'""")
        dat, thay, tc = khoa("ethopex_cta_dat"), khoa("ethopex_cta_thay"), khoa("ethopex_tu_choi")
        thay_nguoc = {int(v): int(k) for k, v in thay.items()}
        rows = []
        for l in q("""select (p.kinh_thanh->'ethopex'->>'creative_id'), coalesce(p.kinh_thanh->'ethopex'->>'content_id',''), coalesce(p.kinh_thanh->'ethopex'->>'tu',''), coalesce(p.kinh_thanh->'ethopex'->>'den',''),
                coalesce(p.kinh_thanh->'ethopex'->>'lo',''), coalesce(p.kinh_thanh->>'ngon_ngu',''), coalesce(p.kinh_thanh->>'the_loai',''),
                coalesce((select x->>'url' from xv_tap t, jsonb_array_elements(coalesce(t.xuat,'[]'::jsonb)) x where t.phim_id = p.id and coalesce(x->>'url','') <> '' order by x->>'luc' desc limit 1), ''),
                coalesce((select c.keyframe_url from xv_tap t join xv_canh c on c.tap_id = t.id where t.phim_id = p.id and coalesce(c.keyframe_url, '') <> '' order by t.so, c.thu_tu limit 1), p.poster_url, '')
              from xv_phim p where p.project = 'ethopex' and p.kinh_thanh->'ethopex' ? 'creative_id'""").splitlines():
            f = l.split("|")
            if len(f) < 9 or not f[0].isdigit(): continue
            cr = int(f[0]); tu_, den_ = (float(f[2]) if f[2] else None), (float(f[3]) if f[3] else None)
            rows.append({"creative_id": cr, "content_id": int(f[1]) if f[1].isdigit() else None, "tu": tu_, "den": den_, "lo": f[4] or None, "lang": f[5] or None,
                         "dang": {"qc_canh_that": "cảnh thật", "qc_ke_chuyen": "kể chuyện"}.get(f[6], f[6] or None), "video": f[7] or None, "anh": f[8] or None,
                         "cta_dat": str(cr) in dat, "thay_cho": thay_nguoc.get(cr), "tu_choi": (tc.get(str(cr)) or {}).get("ly_do")})
        # DẠNG THEO DÒNG PHIM (anh 26/11/2026 "sao vẫn hỏi duyệt camp CT"): studio chỉ có qc_canh_that / qc_ke_chuyen → creative CC2 lô dp<id>lt bị ghi 'cảnh thật' (CT, dạng gác)
        # trong hàng chờ duyệt. Lô dp<id>… là của etp.dong_phim #id → dạng = loại dòng (CC2 → cảnh cuối logo). LT giữ nhãn cũ (cuu_cham tính LT gồm cảnh thật).
        loai_dong = dict(l.split("|", 1) for l in q("select id, loai from etp.dong_phim where loai is not null").splitlines() if "|" in l)
        for r in rows:
            m = re.match(r"dp(\d+)", r["lo"] or ""); lo_ = loai_dong.get(m.group(1)) if m else None
            if lo_ and lo_ != "LT" and DG.DONG.get(lo_): r["dang"] = DG.DONG[lo_]
        # dạng theo tên camp đang dùng creative (chính xác hơn loại studio) + khoá đoạn: bản CTA cũ mang đoạn của bản sửa
        dang_camp = {int(a): b for a, b in (l.split("|", 1) for l in q("select creative_id, string_agg(distinct ten, ' ') from etp.camp where creative_id is not null group by 1").splitlines() if l)}
        theo = {r["creative_id"]: r for r in rows}
        for r in rows:
            t = (dang_camp.get(r["creative_id"]) or "").lower(); r["dang"] = DG.theo_ten(t, r["dang"])
            r["doan"] = f"{r['content_id']}:{round(r['tu'])}-{round(r['den'])}" if r["tu"] is not None and r["den"] is not None else f"cr:{r['creative_id']}"
        # DẠNG THẬT TỪ THƯ VIỆN (29/10/2026: sổ studio chỉ có qc_canh_that / qc_ke_chuyen → bản "chọn phe", "trước sau"… bị ghi cảnh thật): bản đi qua etp.thu_vien thì thư viện là nguồn đúng
        tv_dang = dict(l.split("|", 1) for l in q("select creative_id, dang from etp.thu_vien where creative_id is not null").splitlines() if "|" in l)
        for r in rows: r["dang"] = tv_dang.get(str(r["creative_id"]), r["dang"])
        for cu_, moi_ in thay.items():
            if int(cu_) in theo and int(moi_) in theo: theo[int(cu_)]["doan"] = theo[int(moi_)]["doan"]
        ghi("creative", rows, ["creative_id"], {"creative_id": "int", "content_id": "int", "dang": "text", "tu": "numeric", "den": "numeric", "doan": "text", "lang": "text", "lo": "text",
            "video": "text", "anh": "text", "cta_dat": "boolean", "thay_cho": "int", "tu_choi": "text"})
        # NGÔN NGỮ CREATIVE THIẾU → lấy theo phim (22/11/2026: 3.139 creative lang trống — bản ảnh tĩnh / thư viện không qua xv_phim; đường lên camp coalesce 'en' dựng phim ES bằng khuôn EN)
        q("""update etp.creative r set lang = f.locale from etp.phim f where f.content_id = r.content_id and r.lang is null and f.locale in ('en', 'es')""")
    except Exception as e: loi.append(f"phim/creative: {e}")
    moc('tài nguyên')
    # ── tài nguyên: tài khoản QC · Page · pixel · tên miền (tab Tài nguyên)
    try:
        rows = []
        for loai, duong in (("tk_qc", "/api/v1/ad-accounts?page_size=200"), ("page", "/api/v1/facebook-pages?page_size=200"), ("pixel", "/api/v1/my-asset-groups/pixels"), ("ten_mien", "/api/v1/my-asset-groups/domains")):
            d = EA.doc_het(duong); ds = d.get("data", d) if isinstance(d, dict) else d
            for x in ds or []:
                rows.append({"loai": loai, "id": x.get("id"), "external_id": str(x.get("external_id") or ""), "ten": x.get("display_name") or x.get("name"), "trang_thai": x.get("status"),
                             "them": {k: x.get(k) for k in ("account_controls_status", "ads_restricted", "picture_url", "link", "available", "facebook_bm_id", "is_published", "used_by_asset_group", "cache_status") if x.get(k) is not None}})
        ghi("tai_nguyen", rows, ["loai", "id"], {"loai": "text", "id": "bigint", "external_id": "text", "ten": "text", "trang_thai": "text", "them": "jsonb"})
    except Exception as e: loi.append(f"tai_nguyen: {e}")
    moc('chữ QC đội')
    # ── CHỮ QC CỦA ĐỘI (anh 27/11/2026 "hover thì show các mẫu mà các camp đang thắng của Kiên và đội đang áp dụng"): creative của camp đội lãi 7 ngày
    # chưa có trong etp.chu_doi → đọc /api/v1/creatives/<id>.asset_spec (chỉ đọc), tối đa 80 / lượt; phiếu lên camp etp2 đọc bảng này
    try:
        moi = [int(x) for x in q("""select c.creative_id from etp.camp_ngoai c join etp.so_ngay_ngoai n using (camp_id)
            where n.ngay > current_date - 7 and c.creative_id is not null and not exists (select 1 from etp.chu_doi d where d.creative_id = c.creative_id)
            group by c.creative_id having sum(n.thu) > sum(n.chi) and sum(n.chi) >= 5 order by sum(n.thu) - sum(n.chi) desc limit 80""").split()]
        def doc_cr(i):
            try: return i, api(f"/api/v1/creatives/{i}")
            except Exception: return i, None
        rows = []
        with ThreadPoolExecutor(8) as ex:
            for i, d in ex.map(doc_cr, moi):
                if not d: continue
                sp = d.get("asset_spec"); sp = json.loads(sp) if isinstance(sp, str) and sp.strip().startswith("{") else (sp or {})
                rows.append({"creative_id": i, "content_id": d.get("content_id"), "nguoi": d.get("user_name"),
                             "pt": sp.get("primaryTexts") or ([d["body"]] if d.get("body") else []), "hl": sp.get("headlines") or ([d["title"]] if d.get("title") else []), "de": sp.get("descriptions") or []})
        kq["so_chu_doi"] = ghi("chu_doi", rows, ["creative_id"], {"creative_id": "int", "content_id": "int", "nguoi": "text", "pt": "jsonb", "hl": "jsonb", "de": "jsonb"}) if rows else 0
    except Exception as e: loi.append(f"chu_doi: {e}")
    moc('TRANG PHIM TRONG WORKSPACE')
    # ── TRANG PHIM TRONG WORKSPACE (anh 02/11/2026: tab Phim — phim đã "thêm content" chưa, đủ mô tả / cốt truyện / link tập 1 chưa): trang_phim.py, chỉ đọc Ethopex
    try:
        import trang_phim; kq.update(trang_phim.chay(q, EA.T_NHA))
    except Exception as e: loi.append(f"trang_phim: {e}")
    moc('THƯ VIỆN PHIM + CÓ THỂ TEST')
    # ── THƯ VIỆN PHIM + CÓ THỂ TEST (anh 02/11/2026 "làm mới thư viện đi. Và phim nào có thể test thì đánh dấu vào"): nạp phim mới của thư viện Ethopex
    # (EN/ES) vào kho spy ethopex_content, rồi chon-phim-moi.py --co-the-test chấm lại (đọc kho, ~3 giây) → xv_khoa_ngoai['ethopex_co_the_test'] cho tab Phim
    try:
        import thu_vien_phim; kq.update(thu_vien_phim.chay(EA.T_NHA))
    except Exception as e: loi.append(f"thu_vien: {e}")
    try:   # CHỈ SỐ QUAN TÂM PHIM (anh 03/12/2026): lưu / lượt xem / thích / theo dõi trên ReelShort · DramaBox · NetShort → etp.chi_so_phim, ~60 phim / lượt
        import chi_so_phim; kq.update(chi_so_phim.chay())
    except Exception as e: loi.append(f"chi_so_phim: {e}")
    try:   # CHÍNH SÁCH PHIM (Policy risk / medium / safe — Dol 28/11/2026): đọc dần 25 trang / lượt, trọn vòng ~1,5 giờ → etp.thu_vien_phim.chinh_sach (etp2 hiện ở ngăn phim + phiếu lên camp)
        kq.update(thu_vien_phim.quet_chinh_sach(EA.T_NHA))
    except Exception as e: loi.append(f"chinh_sach_phim: {e}")
    # MỖI BƯỚC MỘT try (09/11/2026: qc-fb-phim --dem quá 300 giây 3 lần / ngày 08/11 lúc kho spy nghẽn — thường 22 giây — kéo bỏ luôn bước chấm "có thể test")
    try:
        # số QC FB tra theo tên phim (máy cào spy đã tra từ khoá etp_phim) → bộ chấm trừ / loại phim nhiều QC (anh 02/11/2026 "ít camp fb")
        r = subprocess.run(["python3", os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "xuong-video", "scripts", "ethopex", "qc-fb-phim.py"), "--dem"], capture_output=True, text=True, timeout=300)
        if r.returncode: loi.append(f"qc_fb_phim: {(r.stderr or r.stdout).strip()[-200:]}")
        else: kq.update(json.loads(r.stdout.strip().splitlines()[-1]))
    except Exception as e: loi.append(f"qc_fb_phim: {e}")
    try:
        r = subprocess.run(["python3", os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "xuong-video", "scripts", "ethopex", "chon-phim-moi.py"), "--co-the-test"],
                           capture_output=True, text=True, timeout=300)
        if r.returncode: loi.append(f"co_the_test: {(r.stderr or r.stdout).strip()[-200:]}")
        else: kq.update(json.loads(r.stdout.strip().splitlines()[-1]))
    except Exception as e: loi.append(f"co_the_test: {e}")
    moc('NHẬN PHIM TỰ ĐỘNG')
    # ── NHẬN PHIM TỰ ĐỘNG (anh 02/11/2026): soát 18+ AI cho phim mới nhận + báo bước hỏng — nhan_tu_dong.py (máy sinh / chấm / lên camp chạy ở chỗ của chúng)
    try:
        import nhan_tu_dong; kq.update(nhan_tu_dong.chay(q))
    except Exception as e: loi.append(f"nhan_tu_dong: {e}")
    try:   # PLAN MỞ RỘNG CAMP THEO PHIM (anh 04/11/2026) — mo_rong.py ghi etp.mo_rong, Cây camp vẽ dòng mờ
        import mo_rong; kq.update(mo_rong.chay(q))
    except Exception as e: loi.append(f"mo_rong: {e}")
    try:   # A/B ĐỦ MẪU MỚI KẾT LUẬN + AB04 tự nhận camp ★ ROAS chạm trần / tăng $30 (anh 08/11/2026) — ab_mau.py
        import ab_mau; kq.update(ab_mau.chay(q))
    except Exception as e: loi.append(f"ab_mau: {e}")
    try:   # LỘ TRÌNH TỰ ĐỘNG THÍ ĐIỂM (anh 07/11/2026) — chỉ phim trong cau_hinh lo_trinh_tu_dong; đọc etp.mo_rong vừa ghi
        import lo_trinh_phim; kq.update(lo_trinh_phim.chay(q))
    except Exception as e: loi.append(f"lo_trinh_phim: {e}")
    moc('nhật ký luật')
    # ── nhật ký luật
    try:
        nk = khoa("ethopex_nhat_ky", "[]"); rows = []
        for x in nk:
            try: luc = dt.datetime.strptime(x["luc"], "%H:%M %d/%m/%Y").replace(tzinfo=dt.timezone(dt.timedelta(hours=7))).isoformat()
            except Exception: continue
            rows.append({"luc": luc, "viec": x.get("viec") or "?", "camp_id": x.get("id"), "goc": x.get("goc"), "truoc": None if x.get("truoc") is None else str(x.get("truoc")),
                         "sau": None if x.get("sau") is None else str(x.get("sau")), "ok": x.get("ok"), "loi": x.get("loi"), "luat": x.get("luat"), "ai": x.get("ai")})
        if rows:
            j = json.dumps(rows, ensure_ascii=False)
            q(f"""insert into etp.nhat_ky (luc, viec, camp_id, goc, truoc, sau, ok, loi, luat, ai)
                  select luc, viec, camp_id, goc, truoc, sau, ok, loi, luat, ai from jsonb_to_recordset($J${j}$J$::jsonb)
                  as x(luc timestamptz, viec text, camp_id int, goc int, truoc text, sau text, ok boolean, loi text, luat text, ai text)
                  on conflict do nothing""")   # KHÔNG CHÉP LẠI: khoá etp_nhat_ky_mot_dong (0392, nulls not distinct, gồm câu lỗi) — trước đó khoá coi NULL là khác nhau, dòng lỗi bị chép lại mỗi lượt 10 phút (27/10, 01/11/2026)
    except Exception as e: loi.append(f"nhat_ky: {e}")
    moc('HẬU KIỂM CỬA')
    # ── HẬU KIỂM CỬA (sau khi chép nhật ký): camp mới / tăng ngân sách / bật không có dòng cửa cho qua → canh_bao đỏ 'cua_lot' (chỉ đọc + báo, không tắt camp)
    try:
        if hk_cu is not None: kq["hau_kiem"] = HK.xet(q, hk_cu, hk_ds, auto=lambda p: EA._goi(p))
    except Exception as e: loi.append(f"hau_kiem: {e}")
    # kho thô + nước giao chạy nền (kho_tho) — chờ nó trong phần giờ còn dư rồi mới ghi đếm cuối lượt
    try: kt.result(timeout=max(5, con_lai() - 30))
    except Exception as e: print(f"bc_ad / nước giao: chưa xong trong giờ còn dư của lượt ({type(e).__name__})")
    KT.shutdown(wait=False)
    ghi_luot(lan, kq, loi)   # cập nhật lỗi + đếm của cả lượt (`xong` đã ghi sau số theo giờ, giữ nguyên)
    print(json.dumps({**kq, "moc": MOC, "loi": loi}, ensure_ascii=False))
    moc('BẢN XEM NHẸ cho creative chấm lỗi vì vid')
    # ── BẢN XEM NHẸ cho creative chấm lỗi vì video (anh 26/10/2026 "lỗi thì phải có cách xử lý") — cham-nhe.py, tối đa 1 creative / lượt
    try:
        r = subprocess.run(["python3", os.path.join(os.path.dirname(os.path.abspath(__file__)), "cham-nhe.py")], capture_output=True, text=True, timeout=540)
        if (r.stdout or r.stderr).strip(): print((r.stdout + r.stderr).strip()[-300:])
    except Exception as e: print(f"cham-nhe: {e}")
    moc('ẢNH CREATIVE KHÔNG BAO GIỜ THIẾU')
    # ── ẢNH CREATIVE KHÔNG BAO GIỜ THIẾU (anh 31/10/2026) — anh-creative.py: khung chấm / ffmpeg từ video → etp.anh_cr, 60 creative / lượt
    try:
        r = subprocess.run(["python3", os.path.join(os.path.dirname(os.path.abspath(__file__)), "anh-creative.py"), "--so", "60"], capture_output=True, text=True, timeout=240)
        if '"thieu": 0' not in r.stdout or r.stderr.strip(): print(("anh-creative: " + r.stdout + r.stderr).strip()[-300:])
    except Exception as e: print(f"anh-creative: {e}")
    moc('BÀI QC NHƯ NGƯỜI DÙNG THẤY')
    # ── BÀI QC NHƯ NGƯỜI DÙNG THẤY (anh 20/11/2026) — bai-qc.py: chữ QC + CTA của creative, Page + tên miền của camp → etp.bai_cr / etp.bai_camp (chỉ GET)
    try:
        r = subprocess.run(["python3", os.path.join(os.path.dirname(os.path.abspath(__file__)), "bai-qc.py"), "--so", "80"], capture_output=True, text=True, timeout=240)
        if '"thieu": 0' not in r.stdout or r.stderr.strip(): print(("bai-qc: " + r.stdout + r.stderr).strip()[-300:])
    except Exception as e: print(f"bai-qc: {e}")
    moc('CHẤM CREATIVE MỌI THÀNH VIÊN')
    # ── CHẤM CREATIVE MỌI THÀNH VIÊN (anh 31/10/2026) — nap-creative-ngoai.py --tu-dong, chỉ chạy khi etp.cau_hinh.cham_doi.bat
    try:
        r = subprocess.run(["python3", os.path.join(os.path.dirname(os.path.abspath(__file__)), "nap-creative-ngoai.py"), "--tu-dong"], capture_output=True, text=True, timeout=180)
        if '"nap": [' in r.stdout and '"nap": []' not in r.stdout or r.stderr.strip(): print(("cham-doi: " + r.stdout + r.stderr).strip()[-300:])
    except Exception as e: print(f"cham-doi: {e}")
    moc('PHÂN LOẠI CREATIVE ĐỘI')
    # ── PHÂN LOẠI CREATIVE ĐỘI (anh 12/11/2026 "làm cơ chế tự chấm với creative mới của team"): creative đội chấm xong (Worker etp-cham, lượt nào cũng được) mà còn nhãn
    # tạm 'team' → phan_loai_cr.py xếp dạng / nhóm qua ai_chu (donk → ckey, ~1₫ / creative), tối đa 30 / lượt
    try:
        r = subprocess.run(["python3", os.path.join(os.path.dirname(os.path.abspath(__file__)), "phan_loai_cr.py"), "--team", "--toi-da", "30"], capture_output=True, text=True, timeout=300)
        if r.returncode or "không có creative mới" not in r.stdout: print(("phan-loai: " + r.stdout + r.stderr).strip()[-300:])
    except Exception as e: print(f"phan-loai: {e}")
    r = subprocess.run(["python3", os.path.join(os.path.dirname(os.path.abspath(__file__)), "canh-bao.py")], capture_output=True, text=True, timeout=120)   # bước 3: cảnh báo bất thường
    print((r.stdout or r.stderr).strip()[-300:])
    moc('SỐ THẬT TỪNG LUẬT')
    # ── SỐ THẬT TỪNG LUẬT (trang ?t=luat, anh 29/10/2026 "luật cũng cần định kỳ review lại dựa vào số liệu thực tế") — mỗi giờ một lần, ~1 giây
    try:
        # + LUẬT MỚI chạy lượt đầu (máy luật ghi xet_luat có mã chưa có ở so_luat) → chạy ngay, không đợi tròn giờ (anh 02/11/2026: thêm T1 mà tab Luật chưa thấy)
        if q("select coalesce(max(luc), 'epoch') < now() - interval '55 minutes' or exists (select 1 from etp.xet_luat x, jsonb_array_elements(x.xet) e"
             " where not exists (select 1 from etp.so_luat s where s.ma = e->>'ma')) from etp.so_luat") == "t":
            r = subprocess.run(["python3", os.path.join(os.path.dirname(os.path.abspath(__file__)), "so-luat.py")], capture_output=True, text=True, timeout=180)
            print((r.stdout or r.stderr).strip()[-300:])
    except Exception as e: print(f"so-luat: {e}")
    moc('ĐỀ XUẤT BẬC CHO TEAM')
    # ── ĐỀ XUẤT BẬC CHO TEAM (anh 30/10/2026 "chỉ đề xuất, ko tự ý update"): máy luật nhà chấm camp từng người ở chế độ xem (cổng chặn lệnh ghi) — mỗi giờ một lần
    try:
        if q("select coalesce(max(luc), 'epoch') < now() - interval '55 minutes' from etp.xet_luat_ngoai") == "t":
            r = subprocess.run(["python3", os.path.join(os.path.dirname(os.path.abspath(__file__)), "de-xuat-ngoai.py")], capture_output=True, text=True, timeout=1800)
            print((r.stdout or r.stderr).strip()[-300:])
    except Exception as e: print(f"de-xuat-ngoai: {e}")
    moc('TƯ VẤN SỐNG THEO NGƯỜI')
    # ── TƯ VẤN SỐNG THEO NGƯỜI (anh 10/11/2026): bản 'song' cho ô "Nên làm gì bây giờ" trên Tổng quan — mỗi lượt đồng bộ, chỉ đọc kho, không AI (~1 giây)
    try:
        r = subprocess.run(["python3", os.path.join(os.path.dirname(os.path.abspath(__file__)), "tu_van.py"), "--luu"], capture_output=True, text=True, timeout=120)
        if r.returncode: print(f"tu-van: {(r.stderr or r.stdout).strip()[-300:]}")
    except Exception as e: print(f"tu-van: {e}")

    moc('DỊCH SẴN chữ thẻ creative')
    # ── DỊCH SẴN chữ thẻ creative (anh 23/11/2026: "Phần dịch thì phải làm ngay từ lúc sinh ra creative !! … Chỉ các creative đang, chuẩn bị và sẽ chạy !!") —
    # repo etp2 › scripts/dich-truoc.mts: camp ACTIVE · dòng thay thế · hàng chờ lên camp → etp.dich (khoá trùng thẻ), etp.dich_cr ghi creative đã dịch đủ.
    # Đã khởi chạy SONG SONG ở đầu main() (DICH); đây chỉ chờ nó xong trong phần còn dư của trần TRAN_LUOT rồi in lỗi nếu có.
    try:
        if DICH:
            DICH.wait(timeout=max(5, int(TRAN_LUOT - 30 - (time.time() - T_BAT)))); _dich_ra.seek(0); out = _dich_ra.read()
            if DICH.returncode or '"loi": []' not in (out or ""): print(("dich-truoc: " + (out or "")).strip()[-300:])
    except Exception as e: print(f"dich-truoc: {e}")

if __name__ == "__main__": main()
