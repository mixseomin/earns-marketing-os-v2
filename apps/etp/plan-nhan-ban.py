#!/usr/bin/env python3
"""PLAN NHÂN BẢN CAMP ★ ROAS: một lệnh ra bảng "lên kiểu gì, phim nào, clone từ camp nào, ROAS bao nhiêu, bộ tk nào" (anh 03/12/2026).
Thay cho script tay /root/nb70.py + nb70w.py ngày 02/12 (anh: "chuẩn hoá chúng để ko phải dò nhiều lần lặp lại").
Mọi con số lấy từ dữ liệu, không gõ tay:
  · SỔ LUẬT apps/etp/plan-nhan-ban-luat.json: mọi số / điều kiện dưới đây đọc từ sổ, mỗi yêu cầu anh một mục; plan in lại toàn sổ
  · gốc = camp ACTIVE lãi 3 ngày đã khép (chi ≥ $10, thu > chi): camp nhà (etp.camp) + camp Đội (etp.camp_ngoai) của mọi phim qua cổng lên camp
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
KHOA_DOC = {"so_camp", "ns", "goc_chi_min", "nguon_nha", "nguon_doi", "muc_roas", "tran_phim", "tru_am_chi", "luong", "phut_moi_camp", "chot_truoc_phut"}   # khoá mã này đọc
COT = ("#", "Phim", "Kiểu", "K/D", "Clone từ camp", "Bộ gốc", "ROI gốc 3 ngày", "ROI gốc hôm nay", "ROAS", "Bộ tk lên", "Ngân sách $")


def roi(chi, thu):
    return round(100 * (thu - chi) / chi) if chi > 0 else None


def chia(tong, trong_so):
    """hàm thuần: chia `tong` theo trọng số (largest remainder). trong_so {k: w>0}"""
    s = sum(trong_so.values())
    if not s or tong <= 0: return {k: 0 for k in trong_so}
    tho = {k: tong * w / s for k, w in trong_so.items()}
    ra = {k: int(v) for k, v in tho.items()}
    for k in sorted(tho, key=lambda k: -(tho[k] - ra[k]))[: tong - sum(ra.values())]: ra[k] += 1
    return ra


def xep(goc, so, muc_w, bo_dem, da_dung, dang_chay=None, tran=TRAN_PHIM):
    """hàm thuần. goc: [{phim, camp, bo ('' = Đội), lai}] · muc_w {mức: trọng số} · bo_dem {bộ: số camp ACTIVE} · da_dung {(camp, mức)}
    dang_chay {phim: số camp nhà ACTIVE} — chia giỏ: trọng số phim = lãi ÷ (1 + dang_chay), trần mỗi phim `tran` × so
    dang_chay {phim: số camp nhà ACTIVE không âm} (camp âm sẽ bị máy luật cắt nên không tính)
    → danh sách {phim, goc, goc_bo, roas, bo}"""
    dang_chay = dang_chay or {}
    da_dung = set(da_dung)
    theo_phim = {}
    for g in sorted(goc, key=lambda g: -g["lai"]): theo_phim.setdefault(g["phim"], []).append(g)
    cho = {p: sum(1 for g in gs for m in muc_w if (g["camp"], m) not in da_dung) for p, gs in theo_phim.items()}
    lai = {p: max(sum(g["lai"] for g in gs), 0.01) for p, gs in theo_phim.items() if cho[p]}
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
    plan = []
    for p in sorted(n_phim, key=lambda p: -lai[p]):
        gs, n, i = theo_phim[p], 0, 0
        while n < n_phim[p] and i < len(gs) * len(muc_w) * 2:
            g = gs[i % len(gs)]; i += 1
            tu_do = [m for m in sorted(muc_con, key=lambda m: -muc_con[m]) if (g["camp"], m) not in da_dung]
            if not tu_do: continue
            m = next((x for x in tu_do if muc_con[x] > 0), tu_do[0])
            da_dung.add((g["camp"], m)); muc_con[m] -= 1
            b = g["bo"] if g["bo"] and bo_con.get(g["bo"], 0) > 0 and bo_con[g["bo"]] >= max(bo_con.values()) - 2 else max(bo_ds, key=lambda x: bo_con[x])
            bo_con[b] -= 1
            plan.append(dict(phim=p, goc=g["camp"], goc_bo=g["bo"] or "Đội", roas=m, bo=b)); n += 1
    return plan


def tu_kiem():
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
    p3 = xep(goc2, 10, {1.0: 1, 1.1: 1}, {"1": 0}, set(), {}, tran=0.5)
    assert sum(x["phim"] == 1 for x in p3) == 5                                         # trần mỗi phim giữ dù lãi áp đảo
    k, c = moc_khung(dt.datetime(2026, 12, 3, 20, 30))
    assert (k, c) == (dt.datetime(2026, 12, 3, 22), dt.datetime(2026, 12, 3, 21, 50)), (k, c)
    assert moc_khung(dt.datetime(2026, 12, 3, 21, 55))[0] == dt.datetime(2026, 12, 4, 22)       # quá 21:50 → khung 22h hôm sau
    assert {x["khoa"] for x in SO_LUAT} == KHOA_DOC, ("sổ luật lệch mã đọc", {x["khoa"] for x in SO_LUAT} ^ KHOA_DOC)   # yêu cầu ghi sổ mà mã chưa đọc → đỏ
    assert all(x.get("anh") and x.get("ngay") and x.get("mo_ta") for x in SO_LUAT), "mục sổ luật thiếu câu anh / ngày / mô tả"
    print("tự kiểm: đạt")


def doc_du_lieu(so):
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
    def qua_cong(p):   # cùng điều kiện cổng lên camp cong.kiem: sổ phim cấm + chỉ Âu-Mỹ (trừ miễn) — không gọi ly_au_my vì nó chấm AI phim chưa chấm
        if L["nguon_doi"] == "doi_thang" and p not in CG.phim_doi_thang(): return "không phải phim Đội thắng"
        if CG.phim_cam(cts=[p]): return "sổ phim cấm"
        if p in mien or nhom.get(p) == "au_my": return None
        return f"nhóm gốc {nhom.get(p) or 'chưa chấm'}"
    S3 = "select camp_id, sum(chi) chi, sum(thu) thu from etp.{t} where ngay >= current_date-3 and ngay < current_date group by 1"
    SN = "select camp_id, sum(chi) chi, sum(thu) thu from etp.{t} where ngay = current_date group by 1"
    goc = []
    nguon = ([("camp", "so_ngay", False)] if L["nguon_nha"] else []) + ([("camp_ngoai", "so_ngay_ngoai", True)] if L["nguon_doi"] else [])
    for t, tn, la_doi in nguon:
        loc = ""
        bo = "''" if la_doi else "coalesce(c.bo,'')"
        for r in q(f"""with s as ({S3.format(t=tn)}), h as ({SN.format(t=tn)})
            select c.content_id, c.camp_id, {bo}, s.chi, s.thu, coalesce(h.chi,0), coalesce(h.thu,0), coalesce(b.link,''), coalesce(p.ten,'')
            from etp.{t} c join s using(camp_id) left join h using(camp_id) left join etp.thu_vien_phim p on p.content_id = c.content_id
            left join etp.bai_cr b on b.creative_id = etp.creative_cua(c.creative_id, c.ten)
            where s.chi >= {float(L["goc_chi_min"])} and s.thu > s.chi and c.trang_thai = 'ACTIVE' and c.content_id is not null{loc}"""):
            if la_doi:
                ly = bo_doi.get(int(r[0])) if int(r[0]) in bo_doi else qua_cong(int(r[0]))
                if ly: bo_doi[int(r[0])] = ly; continue
            goc.append(dict(phim=int(r[0]), camp=int(r[1]), bo=r[2], chi=float(r[3]), thu=float(r[4]), chi_h=float(r[5]), thu_h=float(r[6]),
                            kd=kl.get(bp.mien(r[7]), "?"), ten=r[8], doi=la_doi, lai=float(r[4]) - float(r[3])))
    muc7 = {float(r[0]): (float(r[1]), float(r[2])) for r in q("""with s as (select camp_id, sum(chi) chi, sum(thu) thu from etp.so_ngay
            where ngay >= current_date-7 and ngay < current_date group by 1)
            select c.roas, sum(s.chi), sum(s.thu) from etp.camp c join s using(camp_id) where c.la_roas and c.roas is not null group by 1""")}
    muc_w = {m: roi(*muc7[m]) for m in MUC if m in muc7 and muc7[m][1] > muc7[m][0]} or {m: 1 for m in MUC}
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
    return goc, muc7, muc_w, BO, bo_dem, da, dang_chay, bo_doi


def in_plan(so, ns):
    goc, muc7, muc_w, BO, bo_dem, da, dang_chay, bo_doi = doc_du_lieu(so)
    plan = xep(goc, so, muc_w, bo_dem, da, dang_chay)
    g = {x["camp"]: x for x in goc}
    ten_bo = lambda b: f"{b} · {BO[b]['ten'].split(' · ')[0]}" if b in BO else str(b)
    pct = lambda c, t: "—" if not c else f"{roi(c, t):+d}% (${c:.0f})"
    dong = []
    for i, p in enumerate(plan, 1):
        x = g[p["goc"]]; p.update(ten=x["ten"], kd=x["kd"], ns=ns)
        dong.append((i, f"{x['ten'][:34]} ({p['phim']})", "Đội" if x["doi"] else "nhà", x["kd"], p["goc"], "Đội" if x["doi"] else ten_bo(x["bo"]),
                     pct(x["chi"], x["thu"]), pct(x["chi_h"], x["thu_h"]), f"{p['roas']:.1f}", ten_bo(p["bo"]), ns))
    print(f"## Plan nhân bản ★ ROAS — {dt.datetime.now(dt.timezone.utc) + dt.timedelta(hours=7):%H:%M %d/%m} giờ VN · {len(plan)} camp · ${len(plan) * ns} / ngày\n")
    print("| " + " | ".join(COT) + " |\n|" + "---|" * len(COT))
    for d in dong: print("| " + " | ".join(str(v) for v in d) + " |")
    tom = {}
    for p in plan: tom.setdefault(p["phim"], []).append(p)
    lp = {}
    for x in goc: lp[x["phim"]] = lp.get(x["phim"], 0) + x["lai"]
    print("\n### Gom theo phim (chia giỏ: lãi ÷ (1 + camp nhà đang chạy))\n| Phim | K/D | Camp nhà đang chạy (trừ âm) | Số camp mới | Gốc | ROAS | Bộ tk | Lãi 3 ngày các gốc phim | Lãi ÷ (1+đang chạy) | ROI 3 ngày |\n|---|---|---|---|---|---|---|---|---|---|")
    for ph, ps in tom.items():
        gg = {p["goc"]: g[p["goc"]] for p in ps}; c = sum(x["chi"] for x in gg.values()); t = sum(x["thu"] for x in gg.values())
        cnt = lambda k: " ".join(f"{v}×{n}" for v, n in sorted({str(p[k]): sum(1 for z in ps if str(z[k]) == str(p[k])) for p in ps}.items()))
        n0 = dang_chay.get(ph, 0)
        print(f"| {ps[0]['ten'][:34]} ({ph}) | {'/'.join(sorted({p['kd'] for p in ps}))} | {n0} | {len(ps)} | {len(gg)} | {cnt('roas')} | {cnt('bo')} | ${lp[ph]:+.0f} | {lp[ph] / (1 + n0):.1f} | {roi(c, t):+d}% |")
    print(f"\n### Căn cứ\n- Chia giỏ: trọng số phim = lãi 3 ngày ÷ (1 + camp nhà ACTIVE không âm của phim; camp âm 3 ngày sẽ bị cắt nên không tính), trần {TRAN_PHIM:.0%} lượt mỗi phim"
          f" ({max(-(-int(so * TRAN_PHIM * 100) // 100), 1)} camp; nới khi ít phim) — phim đang lãi vẫn lên, phim ít camp nhà nhận nhiều hơn")
    print("- Mức ROAS (7 ngày đã khép, camp ★ ROAS): " + " · ".join(
        f"{m:g}: chi ${muc7[m][0]:.0f} ROI {roi(*muc7[m]):+d}%" + ("" if m in muc_w else " (lỗ → không nhận)") for m in MUC if m in muc7))
    print("- Bộ tk (camp ACTIVE hiện có → + plan): " + " · ".join(f"{ten_bo(b)}: {bo_dem[b]} → +{sum(p['bo'] == b for p in plan)}" for b in sorted(bo_dem)))
    print(f"- Gốc đủ điều kiện: {len(goc)} camp ({sum(x['doi'] for x in goc)} của Đội, {len({x['phim'] for x in goc if x['doi']})} phim Đội) · cặp (gốc, mức) đã nhân bản trước đó bỏ qua: {len(da)}")
    if bo_doi: print("- Phim Đội có camp lãi nhưng KHÔNG qua cổng lên camp (bỏ): " + " · ".join(f"{p} ({ly})" for p, ly in sorted(bo_doi.items())))
    print("\n### Luật plan đang áp (sổ apps/etp/plan-nhan-ban-luat.json — yêu cầu mới thêm một mục ở đó)")
    for x in SO_LUAT: print(f"- **{x['khoa']}** = {x['gia_tri']} · {x['mo_ta']} — anh {x['ngay']}: \"{x['anh']}\"")
    k, c = moc_khung(dt.datetime.now(dt.timezone.utc).replace(tzinfo=None) + dt.timedelta(hours=7))
    print(f"- Giờ chạy: camp hẹn khung {k:%H:%M %d/%m}; {len(plan)} camp · {LUONG} luồng ≈ {-(-len(plan) // LUONG) * PHUT_MOI_CAMP} phút → bắt đầu trước {c - dt.timedelta(minutes=-(-len(plan) // LUONG) * PHUT_MOI_CAMP + L['chot_truoc_phut']):%H:%M}")
    os.makedirs(THU_MUC, exist_ok=True)
    f = f"{THU_MUC}/{dt.date.today().isoformat()}.json"; json.dump(plan, open(f, "w"), ensure_ascii=False, indent=0)
    print(f"\nTệp plan: box3 {f} — CHƯA lên camp nào. Lên: plan-nhan-ban.py --chay --lenh \"<câu anh>\"")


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


def chay(lenh, luong, qua_khung=False):
    f = f"{THU_MUC}/{dt.date.today().isoformat()}.json"
    plan = json.load(open(f)); claim = f"{f[:-5]}-claim"; out = f"{f[:-5]}-ketqua.jsonl"; os.makedirs(claim, exist_ok=True)
    khoa = threading.Lock()
    vn = lambda: dt.datetime.now(dt.timezone.utc).replace(tzinfo=None) + dt.timedelta(hours=7)
    khung, chot = moc_khung(vn()); chot -= dt.timedelta(minutes=L["chot_truoc_phut"])
    xong_du_kien = vn() + dt.timedelta(minutes=-(-len(plan) // max(luong, 1)) * PHUT_MOI_CAMP)
    print(f"{len(plan)} camp · {luong} luồng · ~{PHUT_MOI_CAMP:g} phút/camp → dự kiến xong {xong_du_kien:%H:%M} · khung chạy {khung:%H:%M %d/%m} · chốt tạo {chot:%H:%M}", flush=True)
    if xong_du_kien > chot and not qua_khung:
        print(f"⚠ không kịp hết: camp tạo sau {chot:%H:%M} sẽ hẹn khung kế (24 giờ sau) — tới {chot:%H:%M} máy DỪNG, phần còn lại chạy lại sau "
              f"(--qua-khung: vẫn tạo, hẹn khung kế)", flush=True)

    def ve(goc, ns):
        a = ["python3", os.path.join(D, "cong.py"), "--ve-truc-tiep", "nhan_ban", "--camp", str(goc), "--lenh", lenh, "--ns", str(ns)]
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
            a += ["--that", "--luat", "lệnh trực tiếp " + lenh, "--ai", f"anh (chat {dt.date.today():%d/%m/%Y})"]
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
    elif "--chay" in a:
        if not o("--lenh"): raise SystemExit('--chay cần --lenh "<nguyên văn câu anh>"')
        chay(o("--lenh"), int(o("--luong", LUONG)), "--qua-khung" in a)
    else: in_plan(int(o("--so", L["so_camp"])), int(o("--ns", L["ns"])))
