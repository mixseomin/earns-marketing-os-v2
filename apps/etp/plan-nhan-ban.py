#!/usr/bin/env python3
"""PLAN NHÂN BẢN CAMP ★ ROAS: một lệnh ra bảng "lên kiểu gì, phim nào, clone từ camp nào, ROAS bao nhiêu, bộ tk nào" (anh 03/12/2026).
Thay cho script tay /root/nb70.py + nb70w.py ngày 02/12 (anh: "chuẩn hoá chúng để ko phải dò nhiều lần lặp lại").
Mọi con số lấy từ dữ liệu, không gõ tay:
  · SỔ LUẬT apps/etp/plan-nhan-ban-luat.json: mọi số / điều kiện dưới đây đọc từ sổ, mỗi yêu cầu anh một mục; plan in lại toàn sổ
  · gốc = camp ACTIVE lãi 3 ngày đã khép (chi ≥ $10, thu > chi), KHÔNG yếu (goc_yeu), gốc tốt đi trước (goc_tot): camp nhà (etp.camp) + camp Đội (etp.camp_ngoai) của mọi phim qua cổng lên camp
    (Âu-Mỹ hoặc miễn, không trong sổ cấm — anh 03/12/2026 "trong phần Phim đội cũng có nhiều camp lãi")
  · CHIA GIỎ (anh 03/12/2026: "chia bánh ra nhiều giỏ để an toàn về lâu dài"): số bản mỗi phim chia theo
    lãi 3 ngày ÷ (1 + số camp nhà ACTIVE của phim) — phim đã nhiều camp nhà vẫn nhận nhưng tỷ lệ thấp, phim lãi mà ít camp nhà nhận nhiều;
    trần mỗi phim TRAN_PHIM (15%) của lượt (nới tới so/số phim khi ít phim); không quá số cặp gốc × mức còn trống
  · mức ROAS chia theo ROI % 7 ngày của từng mức ★ ROAS (mức lỗ không nhận); cặp (gốc, mức) đã nhân bản rồi thì bỏ
  · bộ tk: giữ bộ của gốc nhà khi bộ đó còn chỗ, còn lại đổ vào bộ đang ít camp ACTIVE nhất (sổ ethopex_bo_tk)
  · K/D theo link bài của creative camp gốc (etp.bai_cr: form-chu.json = D, chu-kieu.json kien = K), cùng nguồn bao-plan.py
CHỈ ĐỌC mặc định. Lên camp chỉ khi anh ra lệnh trong chat:
  python3 apps/etp/plan-nhan-ban.py [--so 70] [--ns 5]           → bảng plan + ghi /root/plan-nhan-ban/<ngày>.json   (box3)
  python3 apps/etp/plan-nhan-ban.py --chay --lenh "<câu anh>" [--luong 15] [--qua-khung]  → lên đúng tệp plan hôm nay, song song, ghi <ngày>-ketqua.jsonl
    GIỜ: camp hẹn khung 22:00 VN (nhan-ban.gio_len), tạo sau 21:50 là sang khung 22h HÔM SAU; 15 luồng song song (nhan-ban nhả khe CPU sau lệnh tạo) → 70 camp ~35 phút,
    bắt đầu trước ~21:00. Tới chốt 21:48 máy dừng nhận camp mới (trừ --qua-khung)
  python3 apps/etp/plan-nhan-ban.py --json [--so --ns --muc 0.9,1.0 --nguon nha,doi --goc-chi-min 10 --tran-phim 0.15]   → JSON cho ngăn 🗂 Plan etp2,
    ghi /root/plan-nhan-ban/<ngày-giờ>.json; anh bấm Gửi + ✓ Xác nhận → --chay --tep <ngày-giờ> --nut [--gio-chay ngay | "YYYY-MM-DD HH:MM"] (anh 03/12/2026
    "bấm vào sẽ nhìn thấy drawer để xem plan chi tiết … Bấm submit + confirm thì sẽ chạy")
  python3 apps/etp/plan-nhan-ban.py --tu-kiem
tra-repo-ok: mã dán keo nội bộ etp (sổ etp.* + cong.py + nhan-ban.py của nhà)"""
import datetime as dt, json, os, re, subprocess, sys, threading
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D)
R = os.path.dirname(os.path.dirname(D))
NB = os.path.join(R, "apps/xuong-video/scripts/ethopex/nhan-ban.py")
THU_MUC = "/root/plan-nhan-ban"
# MỌI SỐ / ĐIỀU KIỆN của plan nằm ở sổ luật plan-nhan-ban-luat.json (anh 03/12/2026 "chuẩn hoá bước plan này vì có khả nhiều yêu cầu") — mỗi yêu cầu anh một mục
SO_LUAT = json.load(open(os.path.join(D, "plan-nhan-ban-luat.json")))["luat"]
L = {x["khoa"]: x["gia_tri"] for x in SO_LUAT}
PHUT_MOI_CAMP = L["phut_moi_camp"]; LUONG = L["luong"]; MUC = tuple(L["muc_roas"]); TRAN_PHIM = L["tran_phim"]
THAM_DO = {float(k): float(v) for k, v in (L.get("muc_tham_do") or {}).items()}
CHO_TOT = {float(k): float(v) for k, v in (L.get("muc_cho_tot") or {}).items()}   # mức thăm dò THÊM khi chợ tốt (etp.cau_hinh.tang_cuong.bat) — anh 17/12/2026
NS_MANH = L.get("ns_goc_manh") or {}   # ngân sách bản nhân bản của gốc mạnh (anh 17/12/2026)
TD_NAY = dict(THAM_DO)                 # mức thăm dò hiệu lực của lượt đang lập (doc_du_lieu đặt)   # mức ROAS thăm dò {mức: tỷ lệ lượt} (anh 17/12/2026)
KHOA_DOC = {"so_camp", "ns", "goc_chi_min", "goc_lo_2_ngay", "goc_roi_min", "goc_uu_tien_roi", "goc_ngay_lo_chi", "nguon_nha", "nguon_doi", "muc_roas", "muc_tham_do", "muc_cho_tot", "ns_goc_manh", "tran_phim", "tru_am_chi", "luong", "phut_moi_camp", "chot_truoc_phut", "uu_tien_nguoi", "tang_cuong_cho", "goc_moi_nac", "nhip_theo_camp"}   # khoá mã này đọc (tang_cuong_cho · nhip_theo_camp: plan-tu-dong.py đọc)
COT = ("#", "Phim", "Kiểu", "K/D", "Clone từ camp", "Bộ gốc", "ROI gốc 3 ngày", "ROI gốc hôm nay", "ROAS", "Bộ tk lên", "Ngân sách $")


# KHÔNG NHÂN BẢN CAMP / BÀI CỦA NGƯỜI ĐỘI (anh 13/12/2026: "Phần nhân bản camp thì ko nhân bản bài của Sơn để theo dõi xem hiệu suất thế nào"):
# nguoi_id (etp.tai_khoan) → lý do hiện ở danh sách gốc bị bỏ của plan. Áp cho cả plan bấm tay lẫn lịch tự bấm (cùng doc_du_lieu).
KHONG_NHAN_BAN = {115: "camp của Sơn — anh để nguyên theo dõi hiệu suất, không nhân bản (13/12/2026)"}
# ƯU TIÊN NHÂN BẢN CAMP CỦA NGƯỜI ĐỘI (anh 14/12/2026: "Ưu tiên nhân bản camp của Lựu (tăng tỷ lệ)"): sổ luật uu_tien_nguoi {nguoi_id: hệ số}
# → lãi gốc nhân hệ số khi chia giỏ phim, và trong mỗi phim gốc của người đó đi trước gốc khác
UU_TIEN = {int(k): float(v) for k, v in L["uu_tien_nguoi"].items()}

def roi(chi, thu):
    return round(100 * (thu - chi) / chi) if chi > 0 else None


def tham_do_luot(muc, cho_tot, tham_do=None, them=None):
    """hàm thuần: mức thăm dò của một lượt. Chợ tốt → thêm các mức muc_cho_tot CHƯA nằm trong mức chính của lượt."""
    td = dict(THAM_DO if tham_do is None else tham_do)
    if cho_tot: td.update({m: t for m, t in (CHO_TOT if them is None else them).items() if m not in set(muc) and m not in td})
    return td


def ns_theo_goc(ns, roi3, chi3, ns_goc, G=None):
    """hàm thuần: ngân sách bản nhân bản. Gốc 3 ngày khép ROI > G.roi % VÀ tiêu > G.tieu ngân sách → G.ns (gốc đã ≥ G.goc_lon $ → G.ns_goc_lon); không thì ns của lượt."""
    G = NS_MANH if G is None else G
    if not G or roi3 is None or not ns_goc or ns_goc <= 0: return ns
    if roi3 > G["roi"] and chi3 / (ns_goc * 3) > G["tieu"]: return max(ns, G["ns_goc_lon"] if ns_goc >= G["goc_lon"] else G["ns"])
    return ns


def goc_yeu(chi, thu, chi2, thu2):
    """hàm thuần: gốc lãi 3 ngày nhưng YẾU → lý do bỏ | None. chi2 / thu2 = cộng 2 ngày đã khép gần nhất (anh 11/12/2026; số đo ở sổ luật)"""
    if L["goc_lo_2_ngay"] and thu2 < chi2: return f"2 ngày gần nhất lỗ ${chi2 - thu2:.2f}"
    r = 100 * (thu - chi) / chi
    if r < L["goc_roi_min"]: return f"ROI 3 ngày {r:+.0f}% dưới {L['goc_roi_min']:g}%"


def goc_tot(chi, thu, ngay_lo):
    """hàm thuần: gốc được ưu tiên — không ngày lỗ nào và ROI 3 ngày ≥ goc_uu_tien_roi"""
    return not ngay_lo and 100 * (thu - chi) / chi >= L["goc_uu_tien_roi"]


def chia(tong, trong_so):
    """hàm thuần: chia `tong` theo trọng số (largest remainder). trong_so {k: w>0}"""
    s = sum(trong_so.values())
    if not s or tong <= 0: return {k: 0 for k in trong_so}
    tho = {k: tong * w / s for k, w in trong_so.items()}
    ra = {k: int(v) for k, v in tho.items()}
    for k in sorted(tho, key=lambda k: -(tho[k] - ra[k]))[: tong - sum(ra.values())]: ra[k] += 1
    return ra


def xep(goc, so, muc_w, bo_dem, da_dung, dang_chay=None, tran=TRAN_PHIM, cung=()):
    """hàm thuần. goc: [{phim, camp, bo ('' = Đội), lai}] · muc_w {mức: trọng số} · bo_dem {bộ: số camp ACTIVE} · da_dung {(camp, mức)}
    dang_chay {phim: số camp nhà ACTIVE} — chia giỏ: trọng số phim = lãi ÷ (1 + dang_chay), trần mỗi phim `tran` × so
    dang_chay {phim: số camp nhà ACTIVE không âm} (camp âm sẽ bị máy luật cắt nên không tính)
    cung = các mức CHỈ được nhận đúng phần chia theo trọng số (mức thăm dò, sổ luật muc_tham_do): không tính vào sức chứa của gốc và không bao giờ nhận phần dư
    khi mức khác hết cặp trống — thiếu chặn này mức mới (trống ở mọi gốc) hút gần hết lượt (đo 17/12/2026: 54/80 camp về 1.3).
    → danh sách {phim, goc, goc_bo, roas, bo}"""
    dang_chay = dang_chay or {}; cung = set(cung); thuong = [m for m in muc_w if m not in cung] or list(muc_w)
    da_dung = set(da_dung)
    theo_phim = {}
    for g in sorted(goc, key=lambda g: -g["lai"]): theo_phim.setdefault(g["phim"], []).append(g)
    uu = lambda g: g.get("uu", 1)                      # hệ số ưu tiên người đội (sổ uu_tien_nguoi), mặc định 1
    # g["con"] = số bản còn được nhân của gốc đang ở NẤC THỬ (sổ luật goc_moi_nac: gốc nhà là camp mới, chưa có bản nhân bản nào lãi); không có khoá = không giới hạn
    con_g = lambda g: g["con"] if g.get("con") is not None else len(thuong)
    cho = {p: sum(min(sum(1 for m in thuong if (g["camp"], m) not in da_dung), con_g(g)) for g in gs) for p, gs in theo_phim.items()}
    lai = {p: max(sum(g["lai"] * uu(g) for g in gs), 0.01) for p, gs in theo_phim.items() if cho[p]}
    tran_n = max(-(-int(so * tran * 100) // 100), -(-so // max(len(lai), 1)), 1)
    cho = {p: min(c, tran_n) for p, c in cho.items()}
    gio = {p: lai[p] / (1 + dang_chay.get(p, 0)) for p in lai}
    n_phim = {p: 0 for p in lai}
    con = min(so, sum(cho[p] for p in lai))
    while con > 0:                                    # chia theo lãi, phim nào hết cặp thì phần dư sang phim khác
        w = {p: gio[p] for p in lai if n_phim[p] < cho[p]}
        if not w: break
        them = chia(con, w)
        for p, k in them.items():
            k = min(k, cho[p] - n_phim[p]); n_phim[p] += k; con -= k
        if all(v == 0 for v in them.values()): break
    muc_con = chia(sum(n_phim.values()), muc_w)
    tong = sum(n_phim.values()); bo_ds = sorted(bo_dem)
    bo_tran = {b: c for b, c in chia(tong + sum(bo_dem.values()), {b: 1 for b in bo_ds}).items()}
    bo_con = {b: max(bo_tran[b] - bo_dem[b], 0) for b in bo_ds}
    if sum(bo_con.values()) < tong:                   # bộ nào đã quá đều thì vẫn nhận phần dư theo vòng
        for i in range(tong - sum(bo_con.values())): bo_con[bo_ds[i % len(bo_ds)]] += 1
    plan = []; da_nhan = {}
    for p in sorted(n_phim, key=lambda p: -lai[p]):
        gs, n, i = theo_phim[p], 0, 0
        tang = sorted({(uu(g), bool(g.get("tot"))) for g in gs}, reverse=True)   # gốc người được ưu tiên đi trước, rồi gốc tốt, gốc còn lại lấp chỗ thiếu
        vong = [g for t in tang for _ in range(len(muc_w) * 2) for g in gs if (uu(g), bool(g.get("tot"))) == t]
        while n < n_phim[p] and i < len(vong):
            g = vong[i]; i += 1
            if da_nhan.get(g["camp"], 0) >= con_g(g): continue
            tu_do = [m for m in sorted(muc_con, key=lambda m: -muc_con[m]) if (g["camp"], m) not in da_dung and (m not in cung or muc_con[m] > 0)]
            if not tu_do: continue
            m = next((x for x in tu_do if muc_con[x] > 0), tu_do[0])
            da_dung.add((g["camp"], m)); muc_con[m] -= 1
            b = g["bo"] if g["bo"] and bo_con.get(g["bo"], 0) > 0 and bo_con[g["bo"]] >= max(bo_con.values()) - 2 else max(bo_ds, key=lambda x: bo_con[x])
            bo_con[b] -= 1
            plan.append(dict(phim=p, goc=g["camp"], goc_bo=g["bo"] or "Đội", roas=m, bo=b)); n += 1; da_nhan[g["camp"]] = da_nhan.get(g["camp"], 0) + 1
    return plan


def trong_so_muc(muc, muc7, tham_do, roi_fn):
    """hàm thuần: trọng số chia lượt theo mức ROAS. Mức thường: ROI % 7 ngày đã khép, mức lỗ / chưa có số không nhận (không mức nào lãi → chia đều).
    Mức THĂM DÒ (sổ luật muc_tham_do): nhận đúng tỷ lệ cố định của lượt, không xét ROI. muc7 {mức: (chi, thu)}"""
    nen = {m: roi_fn(*muc7[m]) for m in muc if m not in tham_do and m in muc7 and muc7[m][1] > muc7[m][0]} or {m: 1 for m in muc if m not in tham_do}
    ti = sum(tham_do.values())
    if not tham_do or not nen or ti >= 1: return nen or {m: 1 for m in tham_do}
    s = sum(nen.values())
    return {**nen, **{m: s * t / (1 - ti) for m, t in tham_do.items()}}


def tu_kiem():
    _r = lambda c, t: round(100 * (t - c) / c)
    w = trong_so_muc((1.0, 1.1, 1.2), {1.0: (100, 113), 1.1: (100, 118), 1.2: (100, 123)}, {1.3: 0.05}, _r)
    assert chia(80, w)[1.3] == 4 and chia(120, w)[1.3] == 6 and sum(chia(80, w).values()) == 80       # mức thăm dò: đúng 5% lượt dù chưa có số 7 ngày
    assert trong_so_muc((1.0, 1.1), {1.0: (100, 90), 1.1: (100, 120)}, {}, _r) == {1.1: 20}             # không thăm dò: như cũ, mức lỗ không nhận
    assert 1.3 in trong_so_muc((1.0, 1.3), {1.0: (100, 120), 1.3: (100, 50)}, {1.3: 0.05}, _r)          # mức thăm dò đang lỗ vẫn giữ tỷ lệ (anh quyết bỏ ở sổ luật)
    # mức thăm dò KHÔNG hút phần dư: 30 gốc đã dùng gần hết cặp mức thường (còn 1 cặp / gốc), mức 1.3 trống ở mọi gốc → plan vẫn chỉ ≤ phần chia của 1.3
    g30 = [dict(phim=i, camp=100 + i, bo='', lai=10) for i in range(30)]; da30 = {(100 + i, m) for i in range(30) for m in (1.0, 1.1)}
    p30 = xep(g30, 30, {**{m: 19 for m in (1.0, 1.1, 1.2)}, 1.3: 3}, {'1': 0}, da30, tran=1, cung={1.3})
    assert len(p30) == 30 and 1 <= sum(x['roas'] == 1.3 for x in p30) <= 2, [x['roas'] for x in p30]
    assert sum(x['roas'] == 1.3 for x in xep(g30, 30, {**{m: 19 for m in (1.0, 1.1, 1.2)}, 1.3: 3}, {'1': 0}, da30, tran=1)) > 2      # không khai cung → lỗi cũ hiện lại (kiểm có thể đỏ)
    assert chia(10, {"a": 1, "b": 1}) == {"a": 5, "b": 5} and sum(chia(7, {"a": 3, "b": 1, "c": 1}).values()) == 7
    assert chia(0, {"a": 1}) == {"a": 0}
    goc = [dict(phim=1, camp=11, bo="2", lai=30), dict(phim=1, camp=12, bo="", lai=10), dict(phim=2, camp=21, bo="3", lai=5)]
    p = xep(goc, 6, {0.9: 1, 1.0: 1, 1.1: 1}, {"1": 0, "2": 0, "3": 0}, {(11, 1.0)}, tran=1)
    assert len(p) == 6 and (11, 1.0) not in {(x["goc"], x["roas"]) for x in p}          # cặp đã dùng không lặp
    assert len({(x["goc"], x["roas"]) for x in p}) == 6                                 # không trùng cặp trong plan
    assert sum(x["phim"] == 1 for x in p) > sum(x["phim"] == 2 for x in p)              # phim lãi hơn nhận nhiều hơn
    assert xep(goc, 100, {1.0: 1}, {"1": 0}, set(), tran=1).__len__() == 3                      # trần = số cặp còn trống
    assert all(x["bo"] in "123" for x in p) and {x["goc_bo"] for x in p} >= {"Đội"}
    # chia giỏ: phim 1 lãi gấp 8 nhưng đã 30 camp nhà → phim 2 (0 camp) nhận nhiều hơn
    goc2 = [dict(phim=1, camp=10 + i, bo="", lai=80) for i in range(5)] + [dict(phim=2, camp=20 + i, bo="", lai=10) for i in range(5)]
    p2 = xep(goc2, 10, {1.0: 1, 1.1: 1}, {"1": 0}, set(), {1: 30, 2: 0}, tran=1)
    assert sum(x["phim"] == 2 for x in p2) > sum(x["phim"] == 1 for x in p2) >= 1, p2
    G = {"roi": 100, "tieu": 0.5, "ns": 10, "goc_lon": 10, "ns_goc_lon": 15}
    assert ns_theo_goc(5, 120, 9, 5, G) == 10 and ns_theo_goc(5, 120, 40, 20, G) == 15            # gốc mạnh: $10; gốc đã ≥ $10 → $15
    assert ns_theo_goc(5, 100, 9, 5, G) == 5 and ns_theo_goc(5, 300, 7, 5, G) == 5 and ns_theo_goc(5, None, 9, 5, G) == 5 and ns_theo_goc(5, 300, 9, 0, G) == 5 and ns_theo_goc(5, 300, 9, 5, {}) == 5   # ROI phải > 100, tiêu phải > 50%, thiếu số thì $5
    assert tham_do_luot((1.0, 1.1, 1.2), False, {1.3: 0.05}, {0.85: 0.1, 0.9: 0.1}) == {1.3: 0.05}                                      # chợ thường: không thêm
    assert tham_do_luot((1.0, 1.1, 1.2), True, {1.3: 0.05}, {0.85: 0.1, 0.9: 0.1}) == {1.3: 0.05, 0.85: 0.1, 0.9: 0.1}                  # chợ tốt: thêm 0.85 + 0.9
    assert tham_do_luot((0.9, 1.0, 1.1), True, {1.3: 0.05}, {0.85: 0.1, 0.9: 0.1}) == {1.3: 0.05, 0.85: 0.1}                            # mức đã là mức chính thì không thành thăm dò
    p3 = xep(goc2, 10, {1.0: 1, 1.1: 1}, {"1": 0}, set(), {}, tran=0.5)
    assert sum(x["phim"] == 1 for x in p3) == 5                                         # trần mỗi phim giữ dù lãi áp đảo
    # gốc yếu / gốc tốt (anh 11/12/2026)
    assert goc_yeu(100, 150, 60, 59) and goc_yeu(100, 119, 60, 70) and not goc_yeu(100, 120, 60, 60) and not goc_yeu(100, 125, 0, 0)
    assert goc_tot(100, 140, 0) and not goc_tot(100, 160, 1) and not goc_tot(100, 139, 0)
    p4 = xep([dict(phim=1, camp=31, bo="", lai=99), dict(phim=1, camp=32, bo="", lai=5, tot=True)], 3, {1.0: 1, 1.1: 1}, {"1": 0}, set(), tran=1)
    assert [x["goc"] for x in p4] == [32, 32, 31], p4                                     # gốc tốt hết mức rồi mới tới gốc lãi $ nhiều hơn
    # ưu tiên người đội (anh 14/12/2026): gốc hệ số 3 đi trước gốc tốt trong phim, và kéo phim của nó lên khi chia giỏ
    p5 = xep([dict(phim=1, camp=41, bo="", lai=50, tot=True), dict(phim=1, camp=42, bo="", lai=5, uu=3)], 2, {1.0: 1, 1.1: 1}, {"1": 0}, set(), tran=1)
    assert [x["goc"] for x in p5] == [42, 42], p5
    # nhân bản hai nấc (anh 15/12/2026): gốc camp mới đang ở nấc thử chỉ nhận số bản còn lại; hết lượt thì đứng ngoài, phần dư sang gốc khác
    g7 = [dict(phim=1, camp=71, bo="", lai=90, tot=True, con=1), dict(phim=1, camp=72, bo="", lai=5), dict(phim=2, camp=81, bo="", lai=50, con=0)]
    p7 = xep(g7, 6, {0.9: 1, 1.0: 1, 1.1: 1}, {"1": 0}, set(), tran=1)
    assert sum(x["goc"] == 71 for x in p7) == 1 and sum(x["goc"] == 72 for x in p7) == 3 and not any(x["goc"] == 81 for x in p7) and len(p7) == 4, p7
    g6 = [dict(phim=1, camp=51, bo="", lai=10), dict(phim=1, camp=52, bo="", lai=10), dict(phim=2, camp=61, bo="", lai=5), dict(phim=2, camp=62, bo="", lai=5)]
    n2 = lambda gs: sum(x["phim"] == 2 for x in xep(gs, 3, {1.0: 1, 1.1: 1}, {"1": 0}, set(), tran=1))
    assert n2(g6) == 1 and n2([dict(g, uu=3) if g["phim"] == 2 else g for g in g6]) == 2
    k, c = moc_khung(dt.datetime(2026, 12, 3, 20, 30))
    assert (k, c) == (dt.datetime(2026, 12, 3, 22), dt.datetime(2026, 12, 3, 21, 50)), (k, c)
    assert moc_khung(dt.datetime(2026, 12, 3, 21, 55))[0] == dt.datetime(2026, 12, 4, 22)       # quá 21:50 → khung 22h hôm sau
    assert {x["khoa"] for x in SO_LUAT} == KHOA_DOC, ("sổ luật lệch mã đọc", {x["khoa"] for x in SO_LUAT} ^ KHOA_DOC)   # yêu cầu ghi sổ mà mã chưa đọc → đỏ
    assert all(x.get("anh") and x.get("ngay") and x.get("mo_ta") for x in SO_LUAT), "mục sổ luật thiếu câu anh / ngày / mô tả"
    # ĐANG SẢN XUẤT (góp ý #2035): lượt chạy dở + lượt vừa xong mà camp mới chưa vào sổ → plan mới trừ cặp gốc/mức, cộng giỏ phim / bộ
    import tempfile, time
    with tempfile.TemporaryDirectory() as t:
        pl = [dict(goc=11, roas=1.0, phim=1, bo="2", ns=5), dict(goc=12, roas=1.1, phim=1, bo="3", ns=5), dict(goc=21, roas=0.9, phim=2, bo="2", ns=5)]
        for ma, log in (("2026-12-03-150000", "3 camp · dau\n"), ("2026-12-03-140000", "1 camp\nxong: 1/1\n"), ("2026-12-03-130000", "1 camp\n⏹ dừng\n")):
            json.dump(pl if ma.endswith("150000") else pl[:1], open(f"{t}/{ma}.json", "w")); open(f"{t}/{ma}-chay.log", "w").write(log)
        open(f"{t}/2026-12-03-150000-ketqua.jsonl", "w").write(json.dumps({**pl[0], "i": 0, "ok": True, "moi": 901}) + "\n" + json.dumps({**pl[1], "i": 1, "ok": False}) + "\n")
        open(f"{t}/2026-12-03-140000-ketqua.jsonl", "w").write(json.dumps({**pl[0], "i": 0, "ok": True, "moi": 902}) + "\n")
        open(f"{t}/2026-12-03-160000.json", "w").write("[]")   # plan lập mà chưa bấm chạy → không phải đang sx
        sx = dang_sx(t, time.time())
        assert [x["ma"] for x in sx] == ["2026-12-03-140000", "2026-12-03-150000"], sx       # lượt ⏹ bỏ, plan chưa chạy bỏ
        l = sx[1]; assert (l["tong"], l["ok"], l["loi"], l["cho"], l["xong"]) == (3, 1, 1, 1, False), l
        g = gop_sx(sx, {902})                                                                  # 902 đã vào sổ → không tính lại
        assert g["cap"] == {(11, 1.0), (21, 0.9)} and g["n"] == 2 and g["phim"] == {1: 1, 2: 1} and g["bo"] == {"2": 2}, g
        assert gop_sx(sx, set(), bo_ma="2026-12-03-150000")["cap"] == {(11, 1.0)}            # lượt tự chạy không chặn chính nó
        assert dang_sx(t, time.time() + 13 * 3600) == []                                       # log im quá 12 giờ = lượt chết, không giữ chỗ mãi
        p = xep(goc, 6, {0.9: 1, 1.0: 1, 1.1: 1}, {"1": 0, "2": 0, "3": 0}, g["cap"], tran=1)
        assert not {(x["goc"], x["roas"]) for x in p} & g["cap"]                               # plan mới không trùng cặp đang sx
    # hàng đợi lên camp mới (anh 07/12/2026): phiếu trừ camp đã tạo, plan Tạo mới chỉ dòng 'cho'
    g = gop_cho([(5, "2", 3, 1), (5, "", 1, 0), (6, "3", 2, 2)], [dict(cid=7, tt="cho", camp=2), dict(cid=8, tt="xong", camp=3)])
    assert g == dict(phim={5: 3, 7: 2}, bo={"2": 2}, phieu=3, moi=2), g
    print("tự kiểm: đạt")


def dang_sx(thu_muc=THU_MUC, bay_gio=None, cu_gio=12):
    """ĐANG SẢN XUẤT — MỘT định nghĩa cho máy plan, chip 🏭 và ngăn Plan etp2 (anh 03/12/2026 góp ý #2035: "nếu lại bấm vào Plan và nhập số 70
    thì sẽ báo là đang sx 71 camp … để ko bị trùng lặp kế hoạch"). Lượt = <mã>-chay.log có (đã bấm ✓ Xác nhận), log ghi trong cu_gio giờ:
      · chưa xong (log chưa có 'xong:' / '⏹' / Traceback) → các dòng chưa có kết quả là ĐANG SX (cho)
      · đã xong → chỉ còn dòng đã tạo (ok) mà camp mới chưa vào sổ etp.camp (gop_sx lọc) — khoảng trễ đồng bộ cũng không được lập trùng.
    Chỉ đọc tệp, không đụng sổ."""
    import glob, time
    bay_gio = time.time() if bay_gio is None else bay_gio; ra = []
    for fl in sorted(glob.glob(os.path.join(thu_muc, "*-chay.log"))):
        ma = os.path.basename(fl)[:-len("-chay.log")]
        if bay_gio - os.path.getmtime(fl) > cu_gio * 3600: continue
        log = open(fl, encoding="utf-8", errors="replace").read()
        xong = bool(re.search(r"^(xong:|⏹)", log, re.M)) or "Traceback" in log
        try: plan = json.load(open(os.path.join(thu_muc, ma + ".json")))
        except Exception: continue
        kq, fk = {}, os.path.join(thu_muc, ma + "-ketqua.jsonl")
        if os.path.exists(fk):
            for d in open(fk, encoding="utf-8", errors="replace"):
                try: k = json.loads(d); kq[k["i"]] = k
                except Exception: pass
        cho = [] if xong else [p for i, p in enumerate(plan) if i not in kq]
        tao = [k for k in kq.values() if k.get("ok")]
        if xong and not tao: continue
        ra.append(dict(ma=ma, luc=f"{ma[11:13]}:{ma[13:15]} {ma[8:10]}/{ma[5:7]}" if len(ma) > 10 else ma, tong=len(plan), ok=len(tao), loi=len(kq) - len(tao),
                       cho=len(cho), xong=xong, dau=log.split("\n", 1)[0][:200], ns=sum(float(p.get("ns") or 0) for p in plan),
                       dong_cho=[dict(goc=p["goc"], roas=p["roas"], phim=p["phim"], bo=str(p["bo"])) for p in cho],
                       dong_tao=[dict(goc=k["goc"], roas=k["roas"], phim=k["phim"], bo=str(k["bo"]), moi=k.get("moi")) for k in tao]))
    return ra


def gop_sx(sx, trong_so, bo_ma=None):
    """hàm thuần: gộp các lượt dang_sx → cặp (gốc, mức) đang giữ chỗ + số camp mỗi phim / bộ. trong_so = mã camp mới đã vào sổ (đã tính ở sổ rồi).
    bo_ma = lượt đang tự chạy (không tự chặn mình)."""
    cap, phim, bo, n = set(), {}, {}, 0
    for l in sx:
        if l["ma"] == bo_ma: continue
        for d in l["dong_cho"] + [d for d in l["dong_tao"] if d.get("moi") is None or int(d["moi"]) not in trong_so]:
            cap.add((int(d["goc"]), float(d["roas"]))); n += 1
            phim[int(d["phim"])] = phim.get(int(d["phim"]), 0) + 1; bo[d["bo"]] = bo.get(d["bo"], 0) + 1
    return dict(cap=cap, phim=phim, bo=bo, n=n)


def gop_cho(phieu, moi):
    """hàm thuần: hàng đợi lên camp MỚI chưa thành camp (anh 07/12/2026 "phải dựa vào cả danh sách camp đang chờ lên, chuẩn bị lên, đang sx … để
    đến giờ lên thì ko bị thừa, trùng"). phieu = [(phim, bộ|'', số mức ROAS, số camp đã tạo + creative anh ✕ Bỏ)] (etp.phieu_len đang xep/dung/cho_duyet/len);
    moi = ds phim của plan Tạo mới chưa gửi phiếu [{cid, tt, camp}] (tt 'cho' — 'dang'/'xong' đã thành phiếu, tính ở phieu) → giỏ phim / bộ"""
    phim, bo, n_p, n_m = {}, {}, 0, 0
    for ph, b, so, da in phieu:
        k = max(int(so or 1) - int(da or 0), 0)
        if not k: continue
        n_p += k; phim[int(ph)] = phim.get(int(ph), 0) + k
        if b: bo[b] = bo.get(b, 0) + k
    for d in moi:
        if d.get("tt") != "cho": continue
        k = int(d.get("camp") or 1); n_m += k; phim[int(d["cid"])] = phim.get(int(d["cid"]), 0) + k
    return dict(phim=phim, bo=bo, phieu=n_p, moi=n_m)


def tom_sx(sx):
    """tóm cho ngăn Plan / chip 🏭 etp2 (bỏ danh sách dòng)"""
    luot = [{k: v for k, v in l.items() if not k.startswith("dong_")} for l in sx if not l["xong"]]
    return dict(n=sum(l["tong"] for l in luot), cho=sum(l["cho"] for l in luot), ok=sum(l["ok"] for l in luot), loi=sum(l["loi"] for l in luot),
                ns=sum(l["ns"] for l in luot), luot=luot)


def doc_du_lieu(so, muc=None):
    muc = tuple(muc or MUC)
    import cong as CG
    q = lambda s: [l.split("|") for l in CG._q(s).splitlines() if l]
    doc = lambda f: json.load(open(os.path.join(D, f)))
    import importlib.util as iu
    s = iu.spec_from_file_location("bao_plan", os.path.join(D, "bao-plan.py")); bp = iu.module_from_spec(s); s.loader.exec_module(bp)
    kl = bp.kieu_link(doc("form-chu.json"), doc("chu-kieu.json"))
    if not kl: raise SystemExit("KHÔNG đọc được form-chu.json / chu-kieu.json — cột K/D sẽ sai, dừng")
    mien = {int(x) for x in CG.phim_mien_au_my()}
    nhom = {int(r[0]): r[1] for r in q("select content_id, coalesce(nhom_goc,'') from etp.phim")}
    bo_doi = {}   # phim Đội bị bỏ: {phim: lý do}
    # đọc sổ phim cấm + phim Đội thắng MỘT lần (anh 03/12/2026 "giờ chậm quá"): trước gọi CG.phim_cam từng phim = 254 lần psql, 14s / lượt lập plan.
    # Cùng điều kiện phim_cam (khoá có trong object sổ KHOA_PHIM_CAM); đọc lỗi → dừng plan, không coi là không cấm.
    cam = {int(r[0]) for r in q(f"select k from xv_khoa_ngoai, jsonb_object_keys(gia_tri) k where ten = '{CG.KHOA_PHIM_CAM}' and jsonb_typeof(gia_tri) = 'object'") if r[0].strip().isdigit()}
    thang = {int(x) for x in CG.phim_doi_thang()} if L["nguon_doi"] == "doi_thang" else set()
    def qua_cong(p, la_doi=True):   # cùng điều kiện cổng lên camp cong.kiem: sổ phim cấm + chỉ Âu-Mỹ (trừ miễn) — không gọi ly_au_my vì nó chấm AI phim chưa chấm
        # áp cho CẢ camp nhà (góp ý #2112: phim 73388 hoat_hinh có camp nhà lãi lọt plan 06–08/12 → dòng "lỗi 1" mỗi ngày); camp nhà chưa chấm nhóm giữ lại — cổng tự chấm lúc lên
        if la_doi and L["nguon_doi"] == "doi_thang" and p not in thang: return "không phải phim Đội thắng"
        if p in cam: return "sổ phim cấm"
        if p in mien or nhom.get(p) in CG.NHOM_DUOC or (not la_doi and not nhom.get(p)): return None
        return f"nhóm gốc {nhom.get(p) or 'chưa chấm'}"
    S3 = f"select camp_id, sum(chi) chi, sum(thu) thu, count(*) filter (where chi > {float(L['goc_ngay_lo_chi'])} and thu < chi) lo, coalesce(sum(chi) filter (where ngay >= current_date-2),0) c2, coalesce(sum(thu) filter (where ngay >= current_date-2),0) t2 from" + " etp.{t} where ngay >= current_date-3 and ngay < current_date group by 1"
    SN = "select camp_id, sum(chi) chi, sum(thu) thu from etp.{t} where ngay = current_date group by 1"
    goc, goc_bo = [], []
    nguon = ([("camp", "so_ngay", False)] if L["nguon_nha"] else []) + ([("camp_ngoai", "so_ngay_ngoai", True)] if L["nguon_doi"] else [])
    for t, tn, la_doi in nguon:
        loc = ""
        bo = "''" if la_doi else "coalesce(c.bo,'')"
        ai = "(select t.nguoi_id from etp.tai_khoan t where t.ad_account_id = c.ad_account_id limit 1)" if la_doi else "null"
        for r in q(f"""with s as ({S3.format(t=tn)}), h as ({SN.format(t=tn)})
            select c.content_id, c.camp_id, {bo}, s.chi, s.thu, coalesce(h.chi,0), coalesce(h.thu,0), coalesce(b.link,''), coalesce(p.ten,''), s.lo, s.c2, s.t2, {ai}, {"'-'" if la_doi else "coalesce(c.goc::text, '')"}, coalesce(c.ngan_sach, 0)
            from etp.{t} c join s using(camp_id) left join h using(camp_id) left join etp.thu_vien_phim p on p.content_id = c.content_id
            left join etp.bai_cr b on b.creative_id = etp.creative_cua(c.creative_id, c.ten)
            where s.chi >= {float(L["goc_chi_min"])} and s.thu > s.chi and c.trang_thai = 'ACTIVE' and c.content_id is not null{loc}"""):
            if la_doi and r[12] and int(r[12]) in KHONG_NHAN_BAN:   # camp / bài của người này không làm gốc nhân bản
                goc_bo.append(dict(camp=int(r[1]), phim=int(r[0]), ten=r[8], ly=KHONG_NHAN_BAN[int(r[12])])); continue
            k = (int(r[0]), la_doi)
            ly = bo_doi.get(k) if k in bo_doi else qua_cong(int(r[0]), la_doi)
            if ly: bo_doi[k] = ly; continue
            c3, t3, lo = float(r[3]), float(r[4]), int(r[9])
            if (yeu := goc_yeu(c3, t3, float(r[10]), float(r[11]))): goc_bo.append(dict(camp=int(r[1]), phim=int(r[0]), ten=r[8], ly=yeu)); continue
            goc.append(dict(phim=int(r[0]), camp=int(r[1]), bo=r[2], chi=float(r[3]), thu=float(r[4]), chi_h=float(r[5]), thu_h=float(r[6]),
                            kd=kl.get(bp.mien(r[7]), "?"), ten=r[8], doi=la_doi, lai=t3 - c3, tot=goc_tot(c3, t3, lo),
                            uu=UU_TIEN.get(int(r[12]), 1) if la_doi and r[12] else 1, moi=not la_doi and r[13] == "", ns_goc=float(r[14] or 0)))
    muc7 = {float(r[0]): (float(r[1]), float(r[2])) for r in q("""with s as (select camp_id, sum(chi) chi, sum(thu) thu from etp.so_ngay
            where ngay >= current_date-7 and ngay < current_date group by 1)
            select c.roas, sum(s.chi), sum(s.thu) from etp.camp c join s using(camp_id) where c.la_roas and c.roas is not null group by 1""")}
    global TD_NAY
    cho_tot = (CG._q("select coalesce((select gia_tri ->> 'bat' from etp.cau_hinh where khoa = 'tang_cuong'), 'false')") or "").strip() == "true"
    TD_NAY = tham_do_luot(muc, cho_tot)
    muc_w = trong_so_muc(muc, muc7, TD_NAY, roi)
    BO = json.loads(CG._q("select gia_tri::text from xv_khoa_ngoai where ten = 'ethopex_bo_tk'") or "{}")
    dem = {r[0]: int(r[1]) for r in q("select bo, count(*) from etp.camp where trang_thai='ACTIVE' and bo is not null group by 1")}
    bo_dem = {b: dem.get(b, 0) for b in BO}
    da = set()
    for (t,) in q(r"select ten from etp.camp where ten ~ 'roas [0-9.]+ duplicate by [0-9]+'"):
        m = re.search(r"roas ([0-9.]+) duplicate by (\d+)", t); da.add((int(m.group(2)), float(m.group(1))))
    # camp nhà đang chạy của phim, TRỪ camp đang âm (3 ngày khép chi ≥ $3, thu < chi) — máy luật sẽ cắt / dừng chúng nên không tính là giỏ đã đầy (anh 03/12/2026)
    dang_chay = {int(r[0]): int(r[1]) for r in q(f"""with s as (select camp_id, sum(chi) chi, sum(thu) thu from etp.so_ngay
            where ngay >= current_date-3 and ngay < current_date group by 1)
            select c.content_id, count(*) from etp.camp c left join s using(camp_id)
            where c.trang_thai='ACTIVE' and c.content_id is not null and not (coalesce(s.chi,0) >= {float(L["tru_am_chi"])} and s.thu < s.chi) group by 1""")}
    # camp ĐANG SX (lượt Plan đã bấm, chưa vào sổ) giữ chỗ như camp đã có: cặp gốc/mức không lập lại, giỏ phim / bộ tính cả chúng (góp ý #2035)
    sx = dang_sx()
    moi = sorted({int(d["moi"]) for l in sx for d in l["dong_tao"] if str(d.get("moi") or "").isdigit()})
    trong_so = {int(r[0]) for r in q(f"select camp_id from etp.camp where camp_id in ({','.join(map(str, moi))})")} if moi else set()
    g = gop_sx(sx, trong_so)
    da |= g["cap"]
    # NHÂN BẢN HAI NẤC (anh 15/12/2026, sổ luật goc_moi_nac): gốc nhà là camp mới chưa có bản nhân bản nào chín mà lãi → chỉ còn được (so − số bản đã có / đang sx) bản
    nac = L["goc_moi_nac"]; ids = [x["camp"] for x in goc if x.get("moi")]
    chin = {int(r[0]) for r in q(f"""select distinct k.goc from etp.camp k join (select camp_id, sum(chi) chi, sum(thu) thu from etp.so_ngay group by 1) s using(camp_id)
            where k.goc in ({','.join(map(str, ids))}) and k.tao < now() - interval '{int(nac["tuoi_ngay"])} days' and s.chi >= {float(nac["chi_min"])} and s.thu > s.chi""")} if ids else set()
    for x in goc:
        if x.get("moi") and x["camp"] not in chin: x["con"] = max(int(nac["so"]) - len({m for c, m in da if c == x["camp"]}), 0)
    for ph, n in g["phim"].items(): dang_chay[ph] = dang_chay.get(ph, 0) + n
    for b, n in g["bo"].items():
        if b in bo_dem: bo_dem[b] += n
    # hàng đợi lên camp MỚI chưa thành camp: phiếu lên (ngăn 🚀 Lên / Chờ lên) + plan Tạo mới chưa gửi phiếu → giỏ phim / bộ tính cả chúng (anh 07/12/2026)
    phieu = q("""select content_id, coalesce(bo,''), coalesce(array_length(roas_ds,1),1), coalesce(array_length(camp_ids,1),0)
            + (select count(*) from etp.cho_len c where c.phieu_id = p.id and c.trang_thai = 'bo') from etp.phieu_len p
            where trang_thai in ('xep','dung','cho_duyet','len') and tao > now() - interval '3 days'""")
    pm = json.loads(CG._q("select gia_tri::text from etp.cau_hinh where khoa = 'plan_moi'") or "{}")
    gc = gop_cho(phieu, [] if pm.get("xong") else pm.get("ds") or [])
    for ph, n in gc["phim"].items(): dang_chay[ph] = dang_chay.get(ph, 0) + n
    for b, n in gc["bo"].items():
        if b in bo_dem: bo_dem[b] += n
    hen = int(CG._q("select count(*) from etp.camp where trang_thai='ACTIVE' and lich > now()") or 0)   # camp đã tạo, hẹn giờ chưa chạy (đã nằm trong số ACTIVE)
    return goc, goc_bo, muc7, muc_w, BO, bo_dem, da, dang_chay, bo_doi, dict(tom_sx(sx), giu=g["n"], hen=hen, phieu=gc["phieu"], moi=gc["moi"])


def lap(so, ns, muc=None, tran=None):
    """LẬP PLAN → dữ liệu (dùng chung cho bảng chat và ngăn Plan etp2 --json). Tuỳ chọn đè sổ luật áp trước khi gọi (ap_tuy_chon)."""
    muc = tuple(muc or MUC); tran = TRAN_PHIM if tran is None else tran
    goc, goc_bo, muc7, muc_w, BO, bo_dem, da, dang_chay, bo_doi, sx = doc_du_lieu(so, muc)
    plan = xep(goc, so, muc_w, bo_dem, da, dang_chay, tran, cung=TD_NAY)
    g = {x["camp"]: x for x in goc}
    ten_bo = lambda b: f"{b} · {BO[b]['ten'].split(' · ')[0]}" if b in BO else str(b)
    for i, p in enumerate(plan, 1):
        x = g[p["goc"]]
        p.update(i=i, ten=x["ten"], kd=x["kd"], ns=ns_theo_goc(ns, roi(x["chi"], x["thu"]), x["chi"], x.get("ns_goc") or 0), nguon="Đội" if x["doi"] else "nhà", goc_bo_ten="Đội" if x["doi"] else ten_bo(x["bo"]), bo_ten=ten_bo(p["bo"]),
                 chi3=round(x["chi"], 2), roi3=roi(x["chi"], x["thu"]), chi_h=round(x["chi_h"], 2), roi_h=roi(x["chi_h"], x["thu_h"]))
    lp = {}
    for x in goc: lp[x["phim"]] = lp.get(x["phim"], 0) + x["lai"]
    tom = {}
    for p in plan: tom.setdefault(p["phim"], []).append(p)
    phim = []
    for ph, ps in tom.items():
        gg = {p["goc"]: g[p["goc"]] for p in ps}; c = sum(x["chi"] for x in gg.values()); t = sum(x["thu"] for x in gg.values())
        dem = lambda k: " ".join(f"{v}×{n}" for v, n in sorted({str(p[k]): sum(1 for z in ps if str(z[k]) == str(p[k])) for p in ps}.items()))
        n0 = dang_chay.get(ph, 0)
        phim.append(dict(phim=ph, ten=ps[0]["ten"], kd="/".join(sorted({p["kd"] for p in ps})), dang_chay=n0, so=len(ps), goc=len(gg), roas=dem("roas"), bo=dem("bo"),
                         lai3=round(lp[ph], 2), gio=round(lp[ph] / (1 + n0), 2), roi3=roi(c, t)))
    k, c = moc_khung(dt.datetime.now(dt.timezone.utc).replace(tzinfo=None) + dt.timedelta(hours=7))
    phut = -(-len(plan) // LUONG) * PHUT_MOI_CAMP
    return dict(
        luc=f"{dt.datetime.now(dt.timezone.utc) + dt.timedelta(hours=7):%H:%M %d/%m}", so=so, ns=ns, muc=list(muc), tran=tran, plan=plan, phim=phim,
        muc7=[dict(muc=m, chi=round(muc7[m][0]), roi=roi(*muc7[m]), nhan=m in muc_w) for m in muc if m in muc7],
        bo=[dict(bo=b, ten=ten_bo(b), dang=bo_dem[b], them=sum(p["bo"] == b for p in plan)) for b in sorted(bo_dem)],
        goc_n=len(goc), goc_doi=sum(x["doi"] for x in goc), phim_doi=len({x["phim"] for x in goc if x["doi"]}), da_nb=len(da),
        goc_tot=sum(x["tot"] for x in goc), goc_bo=goc_bo, nac_thu=sum(1 for x in goc if x.get("con") is not None), nac_het=sum(1 for x in goc if x.get("con") == 0),
        bo_doi=[dict(phim=p, ly=("" if d else "camp nhà · ") + ly) for (p, d), ly in sorted(bo_doi.items())],
        luat=[dict(khoa=x["khoa"], gia_tri=x["gia_tri"], mo_ta=x["mo_ta"], anh=x["anh"], ngay=x["ngay"]) for x in SO_LUAT],
        tran_n=max(-(-int(so * tran * 100) // 100), 1), khung=f"{k:%H:%M %d/%m}", phut=phut, dang_sx=sx,
        bat_dau_truoc=f"{c - dt.timedelta(minutes=phut + L['chot_truoc_phut']):%H:%M}")


def ghi_tep(kq, ma=None):
    """ghi plan ra {THU_MUC}/<ma>.json — ma mặc định = ngày (bảng chat); ngăn Plan etp2 dùng ngày-giờ để Xác nhận chạy ĐÚNG bản anh vừa xem"""
    os.makedirs(THU_MUC, exist_ok=True)
    ma = ma or dt.date.today().isoformat()
    if not re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}(-[0-9]{6})?", ma): raise SystemExit(f"mã tệp plan sai: {ma}")
    f = f"{THU_MUC}/{ma}.json"; json.dump(kq["plan"], open(f, "w"), ensure_ascii=False, indent=0)
    json.dump({k: v for k, v in kq.items() if k != "plan"}, open(f"{THU_MUC}/{ma}-tuy-chon.json", "w"), ensure_ascii=False, indent=0)
    return ma, f


def in_plan(so, ns, muc=None, tran=None):
    kq = lap(so, ns, muc, tran); plan = kq["plan"]
    pct = lambda c, r: "—" if not c else f"{r:+d}% (${c:.0f})"
    print(f"## Plan nhân bản ★ ROAS — {kq['luc']} giờ VN · {len(plan)} camp · ${sum(p['ns'] for p in plan):g} / ngày\n")
    print("| " + " | ".join(COT) + " |\n|" + "---|" * len(COT))
    for p in plan:
        d = (p["i"], f"{p['ten'][:34]} ({p['phim']})", p["nguon"], p["kd"], p["goc"], p["goc_bo_ten"], pct(p["chi3"], p["roi3"]), pct(p["chi_h"], p["roi_h"]), f"{p['roas']:g}", p["bo_ten"], p["ns"])
        print("| " + " | ".join(str(v) for v in d) + " |")
    print("\n### Gom theo phim (chia giỏ: lãi ÷ (1 + camp nhà đang chạy))\n| Phim | K/D | Camp nhà đang chạy (trừ âm) | Số camp mới | Gốc | ROAS | Bộ tk | Lãi 3 ngày các gốc phim | Lãi ÷ (1+đang chạy) | ROI 3 ngày |\n|---|---|---|---|---|---|---|---|---|---|")
    for x in kq["phim"]:
        print(f"| {x['ten'][:34]} ({x['phim']}) | {x['kd']} | {x['dang_chay']} | {x['so']} | {x['goc']} | {x['roas']} | {x['bo']} | ${x['lai3']:+.0f} | {x['gio']:.1f} | {x['roi3']:+d}% |")
    print(f"\n### Căn cứ\n- Chia giỏ: trọng số phim = lãi 3 ngày ÷ (1 + camp nhà ACTIVE không âm của phim; camp âm 3 ngày sẽ bị cắt nên không tính), trần {kq['tran']:.0%} lượt mỗi phim"
          f" ({kq['tran_n']} camp; nới khi ít phim) — phim đang lãi vẫn lên, phim ít camp nhà nhận nhiều hơn")
    print("- Mức ROAS (7 ngày đã khép, camp ★ ROAS): " + " · ".join(f"{m['muc']:g}: chi ${m['chi']} ROI {m['roi']:+d}%" + ("" if m["nhan"] else " (lỗ → không nhận)") for m in kq["muc7"]))
    print("- Bộ tk (camp ACTIVE hiện có → + plan): " + " · ".join(f"{b['ten']}: {b['dang']} → +{b['them']}" for b in kq["bo"]))
    g = kq["dang_sx"]; print(f"- Giữ chỗ (giỏ phim / bộ đã tính cả): {g['hen']} camp hẹn giờ chưa chạy · {g['giu']} camp đang sx · {g['phieu']} camp phiếu lên chờ · {g['moi']} camp Tạo mới chờ gửi phiếu")
    print(f"- Nhân bản hai nấc (gốc nhà là camp mới, chưa có bản nhân bản nào chín mà lãi): {kq.get('nac_thu', 0)} gốc đang ở nấc thử, tối đa {L['goc_moi_nac']['so']} bản mỗi gốc · {kq.get('nac_het', 0)} gốc đã hết lượt thử, chờ bản nhân bản chứng minh")
    print(f"- Gốc đủ điều kiện: {kq['goc_n']} camp ({kq['goc_doi']} của Đội, {kq['phim_doi']} phim Đội) · cặp (gốc, mức) đã nhân bản trước đó bỏ qua: {kq['da_nb']}")
    print(f"- Gốc tốt được ưu tiên: {kq['goc_tot']} · gốc lãi nhưng YẾU bị bỏ: {len(kq['goc_bo'])}" + "".join(f"\n  · #{x['camp']} {x['ten'][:30]}: {x['ly']}" for x in kq["goc_bo"]))
    if kq["bo_doi"]: print("- Phim có camp lãi nhưng KHÔNG qua cổng lên camp (bỏ): " + " · ".join(f"{x['phim']} ({x['ly']})" for x in kq["bo_doi"]))
    print("\n### Luật plan đang áp (sổ apps/etp/plan-nhan-ban-luat.json — yêu cầu mới thêm một mục ở đó)")
    for x in kq["luat"]: print(f"- **{x['khoa']}** = {x['gia_tri']} · {x['mo_ta']} — anh {x['ngay']}: \"{x['anh']}\"")
    print(f"- Giờ chạy: camp hẹn khung {kq['khung']}; {len(plan)} camp · {LUONG} luồng ≈ {kq['phut']} phút → bắt đầu trước {kq['bat_dau_truoc']}")
    _, f = ghi_tep(kq)
    print(f"\nTệp plan: box3 {f} — CHƯA lên camp nào. Lên: plan-nhan-ban.py --chay --lenh \"<câu anh>\"")


def ap_tuy_chon(o):
    """tuỳ chọn ngăn Plan etp2 đè sổ luật CHO LƯỢT NÀY (không ghi sổ): --nguon nha,doi · --goc-chi-min N"""
    if o("--nguon") is not None:
        ng = {x.strip() for x in o("--nguon").split(",")}
        if not ng & {"nha", "doi"}: raise SystemExit("--nguon phải có nha và/hoặc doi")
        L["nguon_nha"] = "nha" in ng; L["nguon_doi"] = L["nguon_doi"] or "qua_cong" if "doi" in ng else False
    if o("--goc-chi-min") is not None: L["goc_chi_min"] = float(o("--goc-chi-min"))


def moc_khung(luc_vn):
    """hàm thuần: camp tạo lúc luc_vn (giờ VN, naive) hẹn chạy khung nào — cùng phép nhan-ban.gio_len (khung_doi.len_gio, cách len_gio_cach_phut phút).
    Trả (giờ khung, mốc chót tạo để kịp khung đó)."""
    kd = json.load(open(os.path.join(R, "apps/web/src/lib/etp-bang-luat.json")))["khung_doi"]
    cach = dt.timedelta(minutes=int(kd.get("len_gio_cach_phut", 10)))
    gio_kh = [kd["len_gio_kieu"]["nhan_ban"]] if "nhan_ban" in kd.get("len_gio_kieu", {}) else kd["len_gio"]   # khung theo kiểu camp (nhan-ban.gio_len kieu=nhan_ban)
    for n in range(3):
        for h in sorted(int(x) for x in gio_kh):
            k = dt.datetime.combine(luc_vn.date() + dt.timedelta(days=n), dt.time(h))
            if k >= luc_vn + cach: return k, k - cach
    raise ValueError("khung_doi.len_gio rỗng")


def chay(lenh, luong, qua_khung=False, ma=None, nut=False, gio=None, tu_dong=False):
    """ma = mã tệp plan (mặc định ngày hôm nay) · nut = NÚT ANH BẤM ✓ Xác nhận trên ngăn Plan etp2 (cái bấm chính là lệnh → vé --ngay như mọi nút etp2)
    gio: None = khung cố định (nhan-ban.gio_len) · 'ngay' = chạy ngay (--ngay) · 'YYYY-MM-DD HH:MM' giờ VN anh đặt (--gio --gio-tu-do) — hai cách sau không có chốt khung
    tu_dong = plan-tu-dong.py gọi (lệnh đứng của anh 11/12/2026): chỉ đổi chữ ghi sổ để phân biệt với camp anh tự bấm"""
    ma = ma or dt.date.today().isoformat()
    if not re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}(-[0-9]{6})?", ma): raise SystemExit(f"mã tệp plan sai: {ma}")
    if gio not in (None, "ngay") and not re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2} [0-9]{2}:[0-9]{2}", gio): raise SystemExit(f"--gio-chay sai: {gio} (ngay | YYYY-MM-DD HH:MM)")
    f = f"{THU_MUC}/{ma}.json"
    plan = json.load(open(f)); claim = f"{f[:-5]}-claim"; out = f"{f[:-5]}-ketqua.jsonl"; os.makedirs(claim, exist_ok=True)
    khoa = threading.Lock()
    # hai bản plan lập TRƯỚC khi lượt kia bấm chạy vẫn có thể trùng cặp → chặn ở đây, lúc chạy (góp ý #2035 "để ko bị trùng lặp kế hoạch")
    giu = gop_sx(dang_sx(), set(), bo_ma=ma)["cap"]
    trung = [(i, p) for i, p in enumerate(plan) if (int(p["goc"]), float(p["roas"])) in giu]
    if trung:
        print(f"⚠ bỏ {len(trung)} dòng trùng cặp gốc/mức với lượt đang sx: " + ", ".join(f"{p['goc']}×{p['roas']:g}" for _, p in trung), flush=True)
        with open(out, "a") as o:
            for i, p in trung:
                os.makedirs(f"{claim}/{i}", exist_ok=True); o.write(json.dumps({**p, "i": i, "ok": False, "loi": "trùng cặp gốc/mức với lượt đang sx — bỏ"}, ensure_ascii=False) + "\n")
    vn = lambda: dt.datetime.now(dt.timezone.utc).replace(tzinfo=None) + dt.timedelta(hours=7)
    khung, chot = moc_khung(vn()); chot -= dt.timedelta(minutes=L["chot_truoc_phut"])
    if gio: qua_khung = True   # không hẹn khung → không có chốt
    xong_du_kien = vn() + dt.timedelta(minutes=-(-len(plan) // max(luong, 1)) * PHUT_MOI_CAMP)
    gio_txt = "chạy ngay" if gio == "ngay" else f"giờ anh đặt {gio}" if gio else f"khung chạy {khung:%H:%M %d/%m} · chốt tạo {chot:%H:%M}"
    print(f"{len(plan)} camp · {luong} luồng · ~{PHUT_MOI_CAMP:g} phút/camp → dự kiến xong {xong_du_kien:%H:%M} · {gio_txt}", flush=True)
    if xong_du_kien > chot and not qua_khung:
        print(f"⚠ không kịp hết: camp tạo sau {chot:%H:%M} sẽ hẹn khung kế (24 giờ sau) — tới {chot:%H:%M} máy DỪNG, phần còn lại chạy lại sau "
              f"(--qua-khung: vẫn tạo, hẹn khung kế)", flush=True)

    def ve(goc, ns):
        a = ["python3", os.path.join(D, "cong.py"), "--ve-truc-tiep", "nhan_ban", "--camp", str(goc), "--lenh", lenh, "--ns", str(ns)] + (["--ngay"] if nut else [])   # nut: anh bấm ✓ Xác nhận = lệnh (cùng nghĩa --ngay của etp2 etp-ve.ts)
        for _ in range(2):
            r = subprocess.run(a, capture_output=True, text=True); v = re.findall(r"\b[0-9a-f]{32}\b", r.stdout)
            if v: return v[-1], ""
        return None, (r.stdout + r.stderr).strip()[-300:]

    def mot(i, p):
        try: os.mkdir(f"{claim}/{i}")
        except FileExistsError: return
        v, loi = ve(p["goc"], p["ns"])
        if not v: p.update(ok=False, loi="không cấp được vé: " + loi)
        else:
            a = ["python3", NB, str(p["goc"]), "--roas", f"{p['roas']:g}", "--ns", str(p["ns"])]
            if p["bo"] != p["goc_bo"]: a += ["--bo", p["bo"], "--ep"]
            a += ["--ngay"] if gio == "ngay" else ["--gio", gio, "--gio-tu-do"] if gio else []
            a += ["--that", "--luat", "lệnh trực tiếp " + lenh, "--ai", f"anh ({'lịch Plan tự động' if tu_dong else 'nút Plan etp2' if nut else 'chat'} {dt.date.today():%d/%m/%Y})"]
            r = subprocess.run(a, capture_output=True, text=True, env={**os.environ, "ETP_VE": v})
            try: j = json.loads([l for l in r.stdout.splitlines() if l.startswith("{")][-1])
            except Exception: j = {"ok": False, "loi": (r.stdout + r.stderr).strip()[-400:]}
            p.update(ok=j.get("ok"), moi=j.get("moi"), loi=j.get("loi") or j.get("chan"), chay=j.get("chay"))
        with khoa, open(out, "a") as o: o.write(json.dumps({**p, "i": i}, ensure_ascii=False) + "\n")
        print(("✓" if p.get("ok") else "✗"), i, p["phim"], p["goc"], p["roas"], "bộ", p["bo"], p.get("moi") or p.get("loi"), flush=True)

    viec = list(enumerate(plan)); ts = []
    def tho():
        while True:
            with khoa:
                if not viec: return
                if not qua_khung and vn() >= chot:
                    print(f"⏹ {vn():%H:%M} quá chốt {chot:%H:%M} — dừng, còn {len(viec)} camp chưa tạo (chạy lại --chay sau khung, hoặc --qua-khung)", flush=True)
                    viec.clear(); return
                i, p = viec.pop(0)
            mot(i, p)
    for _ in range(luong): t = threading.Thread(target=tho); t.start(); ts.append(t)
    for t in ts: t.join()
    kq = [json.loads(l) for l in open(out)]
    print(f"xong: {sum(1 for k in kq if k.get('ok'))}/{len(plan)} camp lên · lỗi {sum(1 for k in kq if not k.get('ok'))} → {out}")


if __name__ == "__main__":
    a = sys.argv[1:]
    o = lambda k, d=None: a[a.index(k) + 1] if k in a else d
    if "--tu-kiem" in a: tu_kiem()
    elif "--dang-sx" in a: print(json.dumps(tom_sx(dang_sx()), ensure_ascii=False))   # chip 🏭 etp2: chỉ đọc tệp, không đụng sổ
    elif "--chay" in a:
        if not o("--lenh"): raise SystemExit('--chay cần --lenh "<nguyên văn câu anh>"')
        chay(o("--lenh"), int(o("--luong", LUONG)), "--qua-khung" in a, o("--tep"), "--nut" in a, o("--gio-chay"), "--tu-dong" in a)
    else:
        ap_tuy_chon(o)
        so, ns = int(o("--so", L["so_camp"])), int(o("--ns", L["ns"]))
        muc = tuple(float(x) for x in o("--muc").split(",") if x.strip()) if o("--muc") else None
        tran = float(o("--tran-phim")) if o("--tran-phim") else None
        if "--json" in a:   # ngăn Plan etp2: in JSON + ghi tệp mang mã ngày-giờ → ✓ Xác nhận chạy đúng bản này (--chay --tep <ma>)
            kq = lap(so, ns, muc, tran); kq["tep"], _ = ghi_tep(kq, f"{dt.datetime.now(dt.timezone.utc) + dt.timedelta(hours=7):%Y-%m-%d-%H%M%S}")
            print(json.dumps(kq, ensure_ascii=False))
        else: in_plan(so, ns, muc, tran)
