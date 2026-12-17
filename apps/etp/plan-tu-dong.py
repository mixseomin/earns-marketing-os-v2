#!/usr/bin/env python3
"""🤖 PLAN NHÂN BẢN TỰ ĐỘNG (anh 11/12/2026 23:47: "set lịch trước 10h để có 1 con agent thực hiện việc bấm Plan tạo camp nhân bản với số lượng là tối đa 80 camp.
Bấm xong thì tự duyệt luôn !!"). Mỗi ngày tới giờ bấm: Lập plan (plan-nhan-ban.py --json) → Xác nhận (--chay --nut) → còn thiếu thì lập tiếp phần thiếu, tối đa VONG vòng.
Đây là LỆNH ĐỨNG của anh, đi đúng đường của nút ✓ Xác nhận trên ngăn 🗂 Plan etp2 — không có máy chọn / máy lên camp thứ hai.
  · Cài đặt: etp.cau_hinh 'plan_tu_dong' {bat, gio_bam 'HH:MM', khung 22|7, so, ns, muc[]} — anh sửa ở chip 🤖 trong ngăn Plan etp2; tệp này CHỈ ĐỌC
  · Sổ lượt: etp.cau_hinh 'plan_tu_dong_so' {'YYYY-MM-DD': {tt, luc, xong, khung, muc_tieu, da_co, tong, luot[], ly}} 30 ngày — etp2 CHỈ ĐỌC
  · `so` là TRẦN mỗi khung: camp nhân bản đã hẹn khung đó (anh tự bấm trước) được trừ, không cộng dồn
  · Phanh: nút anh bấm vượt mọi phanh, nhưng lúc lịch chạy thì anh không ngồi đó → dừng khẩn / Ethopex bảo trì / phanh chợ / dừng camp mới đang bật thì GIỮ, báo Telegram, thử lại mỗi nhịp
tt: dang (đang chạy) · giu (phanh đang giữ, còn thử lại) · xong · lo (quá hạn mà chưa chạy được)
  python3 apps/etp/plan-tu-dong.py            → một nhịp (box3, etp-plan-tu-dong.timer mỗi 2 phút)
  python3 apps/etp/plan-tu-dong.py --xem      → in cài đặt + việc kế, không làm gì
  python3 apps/etp/plan-tu-dong.py --tu-kiem
  python3 apps/etp/plan-tu-dong.py --moi-ngay → lượt Tạo mới HÔM NAY chạy ngay dù lịch lưu sau giờ bấm (lệnh trực tiếp của anh, một lần)

🤖 PLAN TẠO MỚI TỰ ĐỘNG (anh 12/12/2026: "Giờ làm tương tự, tìm khung để set tự động bật, sx camp mới cho khung 7h sáng mai"):
  · Cài đặt 'plan_moi_tu_dong' {bat, gio_bam, so, ns, muc[], toi_da, nguon, kieu, dang[]} — chip 🤖 ở ngăn Plan › Tạo mới etp2; camp chạy 07:00 sáng HÔM SAU
  · Tới giờ bấm: POST etp2 /api/hd/etp-plan-moi/lapChayMay (khoá máy chủ) = đúng 🔄 Lập plan + ✓ Xác nhận của nút; creative dựng xong vào Chờ lên,
    anh ✓ Duyệt mới thành camp (bước duyệt creative anh đặt 27/11/2026 — lịch này KHÔNG duyệt thay). Phim lỗi lúc dựng: etp2 buPlanMoi tự bù tới 05:30
  · tt thêm 'cho' (đã gửi, đang dựng / chờ duyệt) → CHOT_MOI phút trước giờ chạy máy đếm camp đã hẹn + creative còn chờ duyệt, báo Telegram, đóng lượt"""
import datetime as dt, fcntl, importlib.util as iu, json, os, subprocess, sys
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D)
KHOA, KHOA_SO = "plan_tu_dong", "plan_tu_dong_so"
MAC = {"bat": False, "gio_bam": "17:00", "khung": 22, "so": 80, "ns": 5, "muc": [1.0, 1.1, 1.2]}
VONG = 3                                    # lập + chạy tối đa 3 vòng: vòng 1 cả lượt, vòng 2–3 bù dòng lỗi
HAN_BAT_DAU = {22: "21:30", 7: "23:30"}     # sau giờ này không bắt đầu lượt mới (khung 22: camp tạo sau 21:50 sang khung hôm sau)
PLAN = os.path.join(D, "plan-nhan-ban.py")
LENH = 'lịch Plan tự động (anh lệnh 11/12/2026: "bấm Plan tạo camp nhân bản … tối đa 80 camp. Bấm xong thì tự duyệt luôn")'
KHOA_MOI, KHOA_MOI_SO = "plan_moi_tu_dong", "plan_moi_tu_dong_so"
MAC_MOI = {"bat": False, "gio_bam": "14:00", "khung": 7, "so": 40, "ns": 5, "muc": [1.0, 1.1, 1.2], "toi_da": 2, "nguon": "tat_ca", "kieu": "dx", "dang": ["AD", "CC2"], "moi_phim": 1, "ngoai": 0, "dang_ngoai": [], "tham_do": {}, "pmax": 0}
HAN_MOI = "22:00"     # sau giờ này không bấm Tạo mới nữa: creative dựng trung vị 2–4 giờ, chậm 7 giờ+, bù tới 05:30
CHOT_MOI = 60         # phút trước giờ chạy: đếm camp + báo Telegram, đóng lượt
ETP2 = "http://127.0.0.1:3880/api/hd/etp-plan-moi/lapChayMay"
KHONG_DUP = "ten !~* 'dup(licated?)?[ _]by[ _]*[0-9]+'"


# TĂNG CƯỜNG CHỢ TỐT (anh 14/12/2026: "Thị trg đang tốt nên tăng số camp mở mới và nhân bản lên … tạo 1 rule tăng cường khi thị trường tốt hơn?
# Nếu hết tốt lại dừng rule đó"): ngưỡng + hệ số ở sổ luật plan-nhan-ban-luat.json mục tang_cuong_cho; trạng thái etp.cau_hinh 'tang_cuong' (etp2 chip 🤖 đọc)
TC = next(x["gia_tri"] for x in json.load(open(os.path.join(D, "plan-nhan-ban-luat.json")))["luat"] if x["khoa"] == "tang_cuong_cho")
KHOA_TC = "tang_cuong"


def tang_cuong(gia, r1, r3, dang_bat, tc=TC):
    """hàm thuần: giá chợ (tỉ lệ so nền 7 ngày) · ROI % hôm qua · ROI % 3 ngày khép · trạng thái đang có → (bật?, lý do). Thiếu số → giữ nguyên trạng thái"""
    so = f"giá chợ {gia * 100:.0f}% · ROI hôm qua {r1:+.0f}% · ROI 3 ngày {r3:+.0f}%" if None not in (gia, r1, r3) else None
    if so is None: return dang_bat, "thiếu số giá chợ / ROI — giữ nguyên trạng thái"
    if dang_bat:
        if gia < tc["gia_tat"] or r1 < tc["roi_hom_qua_tat"]: return False, f"{so} — dưới ngưỡng tắt (giá < {tc['gia_tat'] * 100:.0f}% hoặc ROI hôm qua < {tc['roi_hom_qua_tat']:+}%)"
        return True, f"{so} — vẫn trên ngưỡng tắt"
    if gia >= tc["gia_bat"] and r1 >= tc["roi_hom_qua_bat"] and r3 >= tc["roi_3_ngay_bat"]:
        return True, f"{so} — đủ ngưỡng bật (giá ≥ {tc['gia_bat'] * 100:.0f}%, ROI hôm qua ≥ {tc['roi_hom_qua_bat']:+}%, 3 ngày ≥ {tc['roi_3_ngay_bat']:+}%)"
    return False, f"{so} — chưa đủ ngưỡng bật (giá ≥ {tc['gia_bat'] * 100:.0f}%, ROI hôm qua ≥ {tc['roi_hom_qua_bat']:+}%, 3 ngày ≥ {tc['roi_3_ngay_bat']:+}%)"


def so_tang(so, bat, he_so, tran=200):
    """hàm thuần: số camp lịch khi đang tăng cường"""
    return min(int(round(so * he_so)), tran) if bat else so


def xet_tang_cuong(xem=False):
    """đo giá chợ + ROI cả nhà → ghi etp.cau_hinh 'tang_cuong', báo Telegram khi đổi trạng thái → trạng thái"""
    import cong as CG
    cu = json.loads(CG._q(f"select coalesce((select gia_tri::text from etp.cau_hinh where khoa = '{KHOA_TC}'), '{{}}')") or "{}")
    pc = json.loads(CG._q("select coalesce((select gia_tri::text from etp.cau_hinh where khoa = 'phanh_cho'), '{}')") or "{}")
    gia = pc.get("gia_nay")
    roi = lambda c, t: round(100 * (float(t) - float(c)) / float(c), 1) if c and float(c) > 0 else None
    r = CG._q("""select coalesce(sum(chi) filter (where ngay = current_date-1),0), coalesce(sum(thu) filter (where ngay = current_date-1),0), sum(chi), sum(thu)
        from etp.so_ngay where ngay >= current_date-3 and ngay < current_date""").split("|")
    r1, r3 = roi(r[0], r[1]), roi(r[2], r[3])
    bat, ly = tang_cuong(float(gia) if gia is not None else None, r1, r3, bool(cu.get("bat")))
    vn = dt.datetime.now(dt.timezone.utc) + dt.timedelta(hours=7)
    moi = {"bat": bat, "ly": ly, "gia": gia, "roi_hom_qua": r1, "roi_3_ngay": r3, "luc": f"{vn:%H:%M %d/%m}",
           "doi_luc": cu.get("doi_luc") if bat == bool(cu.get("bat")) and cu else f"{vn:%H:%M %d/%m}",
           "nb_x": TC["he_so_nb"], "moi_x": TC["he_so_moi"], "toi_da_moi": TC["toi_da_moi"]}
    if xem: return moi
    j = json.dumps(moi, ensure_ascii=False).replace("$J$", "")
    CG._q(f"insert into etp.cau_hinh (khoa, gia_tri, ghi, ai, luc) values ('{KHOA_TC}', $J${j}$J$::jsonb, 'tăng cường chợ tốt (sổ luật tang_cuong_cho)', 'plan-tu-dong.py', now())"
          f" on conflict (khoa) do update set gia_tri = excluded.gia_tri, luc = now()")
    if bat != bool(cu.get("bat")) and (cu or bat):
        import html
        mo_dun("lich_gio", "lich-gio.py").bao_tg(("🚀 <b>Tăng cường chợ tốt: BẬT</b>\nNhân bản ×" + f"{TC['he_so_nb']:g}, Tạo mới ×{TC['he_so_moi']:g} + tối đa {TC['toi_da_moi']} creative / phim"
                                                  if bat else "🛑 <b>Tăng cường chợ tốt: TẮT</b>\nLịch về số thường") + f"\n{html.escape(ly)}")
    return moi


# NHỊP THEO SỐ CAMP ĐANG CHẠY (anh 17/12/2026: "Cần tăng tốc tự nhiên số lượng camp nhân bản và mới dựa vào số camp active còn lại" · "xem ổn chưa thì làm"):
# số lên = bù camp chết + camp đang tiêu × g theo chợ — sổ luật plan-nhan-ban-luat.json mục nhip_theo_camp; trạng thái etp.cau_hinh 'nhip_camp' (etp2 chip 🤖 đọc)
NH = next(x["gia_tri"] for x in json.load(open(os.path.join(D, "plan-nhan-ban-luat.json")))["luat"] if x["khoa"] == "nhip_theo_camp")
KHOA_NH = "nhip_camp"
NHIP_NAY = {}   # main() ghi trạng thái nhịp hôm nay cho hai lượt cùng đọc
TEN_CHO = {"tot": "tốt", "thuong": "bình thường", "xau": "xấu"}


def loai_cho(tc, t=None):
    """hàm thuần: trạng thái tăng cường (bat, gia, roi_hom_qua) → 'tot' | 'thuong' | 'xau'. Thiếu số → 'thuong'"""
    t = t or NH["xau"]
    if (tc or {}).get("bat"): return "tot"
    gia, r1 = (tc or {}).get("gia"), (tc or {}).get("roi_hom_qua")
    return "xau" if (gia is not None and float(gia) < t["gia"]) or (r1 is not None and float(r1) < t["roi_hom_qua"]) else "thuong"


def nhip(p, chet, cho, nb_qua, moi_qua, moi_dat, nh=NH):
    """hàm thuần: camp đang tiêu hôm qua · camp chết / ngày · loại chợ · mục tiêu lượt trước của nhân bản / Tạo mới · camp mới lượt trước thực ra (None = chưa biết)
    → {tong, nb, moi, g, bu}. bu = phần Tạo mới dự kiến thiếu dồn sang nhân bản. Mỗi loại đổi không quá ±nac so với lượt trước, trong 1…tran"""
    g = float(nh["g"][cho]); tong = int(round(chet + p * g))
    moi = int(round(tong * (1 - nh["ti_nb"]))); nb = tong - moi
    bu = max(0, moi - int(moi_dat)) if moi_dat is not None else 0
    kep = lambda x, qua: max(1, min(int(nh["tran"]), x if not qua else max(int(qua * (1 - nh["nac"])), min(int(round(qua * (1 + nh["nac"]))), x))))
    return {"tong": tong, "nb": kep(nb + bu, nb_qua), "moi": kep(moi, moi_qua), "g": g, "bu": bu}


def xet_nhip(tc, xem=False):
    """một lần mỗi ngày (từ gio_xet giờ VN, số hôm qua đã khép): đo camp đang tiêu + camp chết → ghi etp.cau_hinh 'nhip_camp', báo Telegram → trạng thái HÔM NAY ({} = chưa xét)"""
    import cong as CG
    vn = dt.datetime.now(dt.timezone.utc).replace(tzinfo=None) + dt.timedelta(hours=7); hom = vn.date().isoformat()
    doc = lambda k: json.loads(CG._q(f"select coalesce((select gia_tri::text from etp.cau_hinh where khoa = '{k}'), '{{}}')") or "{}")
    cu = doc(KHOA_NH)
    if cu.get("ngay") == hom and not xem:
        if bool(cu.get("ap")) == bool(NH["ap"]): return cu
        # anh đổi chạy thử ↔ áp giữa ngày (17/12/2026 "Áp" lúc 14:29): số hôm nay giữ nguyên, chỉ đổi cờ áp — lịch đọc cờ mới ngay nhịp này
        cu = {**cu, "ap": bool(NH["ap"])}; j = json.dumps(cu, ensure_ascii=False).replace("$J$", "")
        CG._q(f"update etp.cau_hinh set gia_tri = $J${j}$J$::jsonb, luc = now() where khoa = '{KHOA_NH}'")
        mo_dun("lich_gio", "lich-gio.py").bao_tg(f"📐 <b>Nhịp theo camp đang chạy: {'ĐÃ ÁP' if cu['ap'] else 'về chạy thử'}</b>\n"
                                                  + (f"Lượt chưa chạy hôm nay lên theo nhịp: <b>{cu['nb']}</b> nhân bản + <b>{cu['moi']}</b> camp mới" if cu["ap"] else "Lịch lên theo số cài"))
        return cu
    if vn.hour < int(NH["gio_xet"]): return {}
    n = int(NH["ngay_chet"])
    p = int(CG._q("select count(distinct camp_id) from etp.so_ngay where ngay = current_date-1 and chi > 0") or 0)
    chet = float(CG._q(f"""select count(*)::numeric / {n} from etp.so_ngay a where a.chi > 0 and a.ngay between current_date-{n + 1} and current_date-2
        and not exists (select 1 from etp.so_ngay b where b.camp_id = a.camp_id and b.ngay = a.ngay + 1 and b.chi > 0)""") or 0)
    if not p: return {}                                           # kho chưa có số hôm qua → không đoán, lịch lên theo số cài
    truoc = lambda k: next((v for d, v in sorted(doc(k).items(), reverse=True) if d < hom and v.get("muc_tieu")), {})
    nb_t, moi_t = truoc(KHOA_SO), truoc(KHOA_MOI_SO)
    cho = loai_cho(tc); kq = nhip(p, chet, cho, nb_t.get("muc_tieu"), moi_t.get("muc_tieu"), moi_t.get("tong") if moi_t.get("tt") == "xong" else None)
    ly = (f"{p} camp đang tiêu · chết {chet:.0f}/ngày (trung bình {n} ngày) · chợ {TEN_CHO[cho]} → tăng {kq['g'] * 100:g}% = {kq['tong']} camp"
          + (f" · lượt Tạo mới trước chỉ ra {moi_t.get('tong')} camp → dồn {kq['bu']} sang nhân bản" if kq["bu"] else "")
          + f" · lượt trước {nb_t.get('muc_tieu', '—')} nhân bản / {moi_t.get('muc_tieu', '—')} mới, mỗi loại đổi tối đa ±{NH['nac'] * 100:g}%")
    moi = {"ngay": hom, "p": p, "chet": round(chet), "cho": cho, **kq, "ap": bool(NH["ap"]), "ly": ly, "luc": f"{vn:%H:%M %d/%m}"}
    if xem: return moi
    j = json.dumps(moi, ensure_ascii=False).replace("$J$", "")
    CG._q(f"insert into etp.cau_hinh (khoa, gia_tri, ghi, ai, luc) values ('{KHOA_NH}', $J${j}$J$::jsonb, 'nhịp theo số camp đang chạy (sổ luật nhip_theo_camp)', 'plan-tu-dong.py', now())"
          f" on conflict (khoa) do update set gia_tri = excluded.gia_tri, luc = now()")
    import html
    mo_dun("lich_gio", "lich-gio.py").bao_tg(f"📐 <b>Nhịp theo camp đang chạy</b>{'' if moi['ap'] else ' (chạy thử, CHƯA áp — lịch vẫn lên theo số cài)'}\n"
                                              f"Hôm nay: <b>{moi['nb']}</b> nhân bản + <b>{moi['moi']}</b> camp mới\n{html.escape(ly)}")
    return moi


def mo_dun(ten, tep):
    s = iu.spec_from_file_location(ten, os.path.join(D, tep)); m = iu.module_from_spec(s); s.loader.exec_module(m); return m


def luc_khung(ngay, khung):
    """hàm thuần: lượt bấm ngày `ngay` → giờ camp chạy (VN, naive). 22 = tối cùng ngày, 7 = sáng hôm sau"""
    return dt.datetime.combine(ngay + dt.timedelta(days=0 if khung == 22 else 1), dt.time(khung))


def viec(cfg, so, vn):
    """hàm thuần: nhịp này làm gì → 'chay' | 'lo' | None. cfg['luc'] = lúc anh lưu cài đặt (VN, naive): lưu SAU giờ bấm của hôm nay thì bắt đầu từ ngày mai"""
    if not cfg.get("bat"): return None
    tt = (so.get(vn.date().isoformat()) or {}).get("tt")
    if tt in ("xong", "lo"): return None
    if tt == "dang": return "chay"          # lượt trước chết giữa chừng (khởi động lại máy) → làm tiếp, kể cả khi đã quá hạn bắt đầu
    gio = lambda s: dt.datetime.combine(vn.date(), dt.time(*map(int, s.split(":"))))
    bam = gio(cfg["gio_bam"])
    if vn < bam or (cfg.get("luc") and cfg["luc"] > bam): return None
    return "chay" if vn < gio(HAN_BAT_DAU[cfg["khung"]]) else "lo"


def hop_le(c):
    """hàm thuần: cài đặt sai thì kêu, không đoán"""
    c = {**MAC, **(c or {})}
    if c["khung"] not in HAN_BAT_DAU: raise ValueError(f"khung sai: {c['khung']}")
    dt.datetime.strptime(c["gio_bam"], "%H:%M")
    if not 1 <= int(c["so"]) <= 200 or not 1 <= float(c["ns"]) <= 30 or not c["muc"]: raise ValueError(f"cài đặt sai: {c}")
    return c


def viec_moi(cfg, so, vn, bo_luc=False):
    """hàm thuần, Tạo mới: → (việc, ngày khoá sổ). 'chot' = lượt đã gửi tới lúc đếm camp; 'chay' / 'lo' như nhân bản; bo_luc = --moi-ngay"""
    for k, st in sorted(so.items()):
        if st.get("tt") == "cho" and st.get("khung") and vn >= dt.datetime.fromisoformat(st["khung"]) - dt.timedelta(minutes=CHOT_MOI): return "chot", k
    hom = vn.date().isoformat(); tt = (so.get(hom) or {}).get("tt")
    if not cfg.get("bat") and not bo_luc: return None, hom
    if tt in ("xong", "lo", "cho"): return None, hom
    if tt == "dang": return "chay", hom
    gio = lambda s: dt.datetime.combine(vn.date(), dt.time(*map(int, s.split(":"))))
    bam = gio(cfg["gio_bam"])
    if not bo_luc and tt != "giu" and (vn < bam or (cfg.get("luc") and cfg["luc"] > bam)): return None, hom
    return ("chay" if vn < gio(HAN_MOI) else "lo"), hom


def hop_le_moi(c):
    c = {**MAC_MOI, **(c or {}), "khung": 7}
    dt.datetime.strptime(c["gio_bam"], "%H:%M")
    if not 1 <= int(c["so"]) <= 200 or not 1 <= float(c["ns"]) <= 30 or not c["muc"] or not c["dang"] or not 1 <= int(c["toi_da"]) <= 4 or not 1 <= int(c["moi_phim"]) <= 4: raise ValueError(f"cài đặt Tạo mới sai: {c}")
    if any(f"{float(m):g}" not in ("0.85", "0.9", "1", "1.1", "1.2") for m in [*c["muc"], *c["tham_do"]]): raise ValueError(f"mức ROAS Tạo mới chỉ 0.85 / 0.9 / 1 / 1.1 / 1.2: {c['muc']} {c['tham_do']}")
    if not 0 <= int(c["pmax"]) <= 50: raise ValueError(f"cài đặt Tạo mới sai (định mức Pmax 0–50): {c}")
    if not 0 <= int(c["ngoai"]) <= 50 or sum(float(t) for t in c["tham_do"].values()) > 0.5 or any(not 0 < float(t) <= 0.3 for t in c["tham_do"].values()): raise ValueError(f"cài đặt Tạo mới sai (thêm ngoài / thăm dò): {c}")
    return c


def tc_moi(c, thieu, khung, cho_tot=False):
    """hàm thuần: cài đặt lịch → TuyChonMoi của etp2 (mức ROAS dạng chuỗi '1', '1.1' như nút)"""
    return {"so": int(thieu), "ns": int(round(float(c["ns"]))), "roas": [f"{float(m):g}" for m in c["muc"]], "toi_da": int(c["toi_da"]), "nguon": c["nguon"],
            "kieu": c["kieu"], "dang": list(c["dang"]), "gio": f"{khung:%Y-%m-%d %H:%M}",
            "moi_phim": int(c["moi_phim"]), "ngoai": int(c["ngoai"]), "dang_ngoai": list(c["dang_ngoai"]), "tham_do": {f"{float(m):g}": float(t) for m, t in c["tham_do"].items()},
            "pmax": 0}   # LƯỢT TỰ BẤM KHÔNG RA CAMP PMAX (anh 18/12/2026 "bước 5 phải dừng lên tự động. Chỉ được plan để sẵn, tao sẽ là người bấm và duyệt") — Pmax chỉ đi từ tab Pmax etp2 anh bấm; dòng cũ:   # NHÁNH PMAX định mức riêng, chỉ khi chợ tốt (anh 17/12/2026 "Khi thị trường tốt thì mở dạng Pmax" · "nhánh độc lập … có định mức riêng")   # số dạng / phim mới ở lượt đầu (anh 17/12/2026 ba vòng dò — etp2 etp-plan-moi lap)


def tu_kiem():
    n = lambda h, m=0, d=12: dt.datetime(2026, 12, d, h, m)
    c = hop_le({"bat": True, "luc": n(23, 50, 11)})
    assert viec(c, {}, n(16, 59)) is None and viec(c, {}, n(17)) == "chay" and viec(c, {}, n(21, 29)) == "chay"
    assert viec(c, {}, n(21, 31)) == "lo"                                             # máy chết cả chiều → kêu, không im
    assert viec({**c, "bat": False}, {}, n(17)) is None
    for tt, kq in (("xong", None), ("lo", None), ("dang", "chay"), ("giu", "chay")): assert viec(c, {"2026-12-12": {"tt": tt}}, n(18)) == kq, tt
    assert viec(c, {"2026-12-12": {"tt": "giu"}}, n(21, 40)) == "lo"                  # phanh giữ tới hết hạn → báo lỡ
    assert viec({**c, "luc": n(18)}, {}, n(18, 2)) is None                            # vừa lưu sau giờ bấm → mai mới chạy
    assert viec({**c, "luc": n(18)}, {}, n(17, 0, 13)) == "chay"
    assert viec({**c, "khung": 7}, {}, n(22)) == "chay"
    assert luc_khung(dt.date(2026, 12, 12), 22) == n(22) and luc_khung(dt.date(2026, 12, 12), 7) == n(7, 0, 13)
    for sai in ({"khung": 13}, {"gio_bam": "25:00"}, {"so": 0}, {"muc": []}):
        try: hop_le(sai); raise SystemExit(f"cài đặt sai mà lọt: {sai}")
        except ValueError: pass
    # Tạo mới
    m = hop_le_moi({"bat": True, "luc": n(23, 50, 11)})
    assert viec_moi(m, {}, n(13, 59))[0] is None and viec_moi(m, {}, n(14)) == ("chay", "2026-12-12") and viec_moi(m, {}, n(22, 1))[0] == "lo"
    assert viec_moi({**m, "luc": n(18)}, {}, n(18, 30))[0] is None                         # lưu sau giờ bấm → mai
    assert viec_moi({**m, "luc": n(18)}, {}, n(18, 30), bo_luc=True)[0] == "chay"           # --moi-ngay: lệnh anh hôm nay
    assert viec_moi({**m, "bat": False}, {}, n(15))[0] is None
    cho = {"2026-12-12": {"tt": "cho", "khung": "2026-12-13 07:00"}}
    assert viec_moi(m, cho, n(23))[0] is None and viec_moi(m, cho, n(6, 0, 13)) == ("chot", "2026-12-12")
    assert viec_moi(m, {"2026-12-12": {"tt": "giu"}}, n(16)) == ("chay", "2026-12-12") and viec_moi(m, {"2026-12-12": {"tt": "dang"}}, n(23))[0] == "chay"
    # tăng cường chợ tốt (anh 14/12/2026)
    T = {"gia_bat": 1.1, "roi_hom_qua_bat": 15, "roi_3_ngay_bat": 12, "gia_tat": 1.0, "roi_hom_qua_tat": 8}
    assert tang_cuong(1.17, 25, 19, False, T)[0] and not tang_cuong(1.05, 25, 19, False, T)[0] and not tang_cuong(1.17, 14, 19, False, T)[0] and not tang_cuong(1.17, 25, 11, False, T)[0]
    assert tang_cuong(1.05, 10, 5, True, T)[0]                                         # giữa hai ngưỡng: đang bật thì giữ bật
    assert not tang_cuong(0.99, 25, 19, True, T)[0] and not tang_cuong(1.2, 7, 19, True, T)[0]   # chợ xấu → tự tắt
    assert tang_cuong(None, 25, 19, True, T)[0] and not tang_cuong(1.2, None, 19, False, T)[0]  # thiếu số → giữ nguyên
    # nhịp theo số camp đang chạy (anh 17/12/2026) — số đo 17/12: 817 camp, chết 84/ngày
    N = {"g": {"tot": 0.08, "thuong": 0.04, "xau": 0}, "ti_nb": 0.7, "nac": 0.25, "tran": 200}
    assert nhip(817, 84, "thuong", None, None, None, N) == {"tong": 117, "nb": 82, "moi": 35, "g": 0.04, "bu": 0}
    assert nhip(817, 84, "tot", None, None, None, N)["tong"] == 149 and nhip(817, 84, "xau", None, None, None, N)["tong"] == 84   # chợ xấu: chỉ bù camp chết
    k = nhip(817, 84, "thuong", 120, 60, 16, N); assert (k["bu"], k["nb"], k["moi"]) == (19, 101, 45), k      # Tạo mới thiếu → dồn sang nhân bản; mới 35 bị giữ ở −25% của 60
    assert nhip(817, 84, "tot", 80, 40, 40, N)["nb"] == 100 and nhip(817, 84, "tot", 80, 40, 40, N)["moi"] == 45   # tăng không quá +25% / lượt
    assert nhip(3000, 400, "tot", None, None, None, N)["nb"] == 200 and nhip(0, 0, "xau", None, None, None, N)["nb"] == 1   # trần / sàn
    assert loai_cho({"bat": True}) == "tot" and loai_cho({"bat": False, "gia": 0.94, "roi_hom_qua": 14.5}) == "xau" and loai_cho({"bat": False, "gia": 0.996, "roi_hom_qua": 14.5}) == "thuong"
    assert loai_cho({"bat": False, "gia": 1.05, "roi_hom_qua": 5}) == "xau" and loai_cho({}) == "thuong" and loai_cho(None) == "thuong"
    assert so_tang(80, True, 1.5) == 120 and so_tang(80, False, 1.5) == 80 and so_tang(180, True, 1.5) == 200
    assert tc_moi(m, 35, n(7, 0, 13)) == {"so": 35, "ns": 5, "roas": ["1", "1.1", "1.2"], "toi_da": 2, "nguon": "tat_ca", "kieu": "dx", "dang": ["AD", "CC2"], "gio": "2026-12-13 07:00", "moi_phim": 1, "ngoai": 0, "dang_ngoai": [], "tham_do": {}, "pmax": 0}
    k = tc_moi(hop_le_moi({**m, "moi_phim": 2, "ngoai": 10, "dang_ngoai": ["PO"], "tham_do": {"0.85": 0.1, "0.9": 0.1}}), 45, n(7, 0, 13))
    assert (k["moi_phim"], k["ngoai"], k["dang_ngoai"], k["tham_do"], k["roas"]) == (2, 10, ["PO"], {"0.85": 0.1, "0.9": 0.1}, ["1", "1.1", "1.2"]), k
    assert tc_moi(hop_le_moi({**m, "pmax": 10}), 45, n(7, 0, 13))["pmax"] == 0 and tc_moi(hop_le_moi({**m, "pmax": 10}), 45, n(7, 0, 13), True)["pmax"] == 0   # lượt tự bấm không bao giờ gửi định mức Pmax, kể cả chợ tốt
    for sai in ({"pmax": 99}, {"muc": [1.3]}, {"dang": []}, {"toi_da": 9}, {"so": 0}, {"moi_phim": 5}, {"ngoai": 99}, {"tham_do": {"0.8": 0.1}}, {"tham_do": {"0.85": 0.4}}):
        try: hop_le_moi(sai); raise SystemExit(f"cài đặt Tạo mới sai mà lọt: {sai}")
        except ValueError: pass
    print("tự kiểm: đạt")


def main(xem=False, moi_ngay=False):
    import traceback
    try: tc = xet_tang_cuong(xem)
    except Exception: traceback.print_exc(); tc = {}
    global NHIP_NAY
    try: nh = NHIP_NAY = xet_nhip(tc, xem)
    except Exception: traceback.print_exc(); nh = NHIP_NAY = {}
    if xem: print(json.dumps({"tang_cuong": tc, "nhip_camp": nh}, ensure_ascii=False, indent=1))
    for ham in (lambda: main_nb(xem, tc), lambda: main_moi(xem, moi_ngay, tc)):   # lượt này hỏng không chặn lượt kia
        try: ham()
        except Exception: traceback.print_exc()


def main_nb(xem=False, tc=None, nh=None):
    nh = NHIP_NAY if nh is None else nh
    import cong as CG
    P = mo_dun("plan_nhan_ban", "plan-nhan-ban.py")
    vn = lambda: dt.datetime.now(dt.timezone.utc).replace(tzinfo=None) + dt.timedelta(hours=7)
    doc = lambda k: json.loads(CG._q(f"select coalesce((select gia_tri::text from etp.cau_hinh where khoa = '{k}'), '{{}}')") or "{}")
    cfg = doc(KHOA)
    if not cfg: return print("chưa cài lịch nhân bản")
    cfg = hop_le(cfg)
    cfg["luc"] = dt.datetime.fromisoformat(CG._q(f"select to_char(luc at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD\"T\"HH24:MI:SS') from etp.cau_hinh where khoa = '{KHOA}'"))
    so = doc(KHOA_SO); v = viec(cfg, so, vn()); ngay = vn().date(); khung = luc_khung(ngay, cfg["khung"])
    if xem: return print(json.dumps({"nhan_ban": {"cai_dat": {**cfg, "luc": str(cfg["luc"])}, "viec": v, "khung": str(khung), "so": so}}, ensure_ascii=False, indent=1))
    if not v: return
    bao = mo_dun("lich_gio", "lich-gio.py").bao_tg
    st = so.get(ngay.isoformat()) or {"luot": []}

    def ghi(**k):
        st.update(k); ds = doc(KHOA_SO); ds[ngay.isoformat()] = st; ds = dict(sorted(ds.items())[-30:])
        j = json.dumps(ds, ensure_ascii=False).replace("$J$", "")
        CG._q(f"insert into etp.cau_hinh (khoa, gia_tri, ghi, ai, luc) values ('{KHOA_SO}', $J${j}$J$::jsonb, 'sổ lượt Plan nhân bản tự động', 'plan-tu-dong.py', now())"
              f" on conflict (khoa) do update set gia_tri = excluded.gia_tri, luc = now()")

    def da_co():
        """camp nhân bản đã có cho khung này: đã vào sổ (mọi trạng thái — camp anh tự tắt không bị tạo bù) + đã tạo / đang tạo mà sổ chưa thấy"""
        n = int(CG._q(f"select count(*) from etp.camp where ten like '%duplicate by%' and lich = timestamp '{khung:%Y-%m-%d %H:%M}' at time zone 'Asia/Ho_Chi_Minh'") or 0)
        sx = P.dang_sx(); moi = sorted({int(d["moi"]) for l in sx for d in l["dong_tao"] if str(d.get("moi") or "").isdigit()})
        co = {int(x) for x in CG._q(f"select camp_id from etp.camp where camp_id in ({','.join(map(str, moi))})").split()} if moi else set()
        return n + P.gop_sx(sx, co)["n"]

    kh = f"{khung:%H:%M %d/%m}"
    if v == "lo":
        ghi(tt="lo", ly=st.get("ly") or f"máy không chạy được trong {cfg['gio_bam']}–{HAN_BAT_DAU[cfg['khung']]}", xong=f"{vn():%H:%M}")
        return bao(f"⛔ <b>Plan tự động</b> hôm nay KHÔNG lên camp cho khung {kh}\nLý do: {st['ly']}")
    ch = CG.doc_cau_hinh(); ch[CG.KHOA_CHI_LENH] = False          # "chỉ lên theo lệnh anh": lịch này chính là lệnh anh
    phanh = CG.chan_cua("nhan_ban", ch) or ("ĐANG DỪNG LÊN CAMP MỚI" if ch.get("dung_camp_moi") else None)
    if phanh and st.get("tt") != "dang":
        if st.get("tt") != "giu": bao(f"⏸ <b>Plan tự động</b> đang giữ, chưa lên camp cho khung {kh}\n{phanh}\nMáy thử lại tới {HAN_BAT_DAU[cfg['khung']]}. Muốn lên ngay thì bấm tay ở ngăn Plan.")
        return ghi(tt="giu", ly=phanh)
    # tăng cường chợ tốt: số camp × hệ số khi đang bật; lượt đã bắt đầu giữ đúng số lúc bắt đầu
    theo_nhip = bool((nh or {}).get("ap") and (nh or {}).get("nb")) and st.get("tt") != "dang"   # nhịp theo camp đang chạy đang ÁP: số của nhịp thay số cài
    muc_tieu = int(st["muc_tieu"]) if st.get("tt") == "dang" and st.get("muc_tieu") else int(nh["nb"]) if theo_nhip else so_tang(int(cfg["so"]), bool((tc or {}).get("bat")), TC["he_so_nb"])
    tang = muc_tieu > int(cfg["so"]) and not theo_nhip
    gio_rieng = [] if P.moc_khung(vn())[0] == khung else ["--gio-chay", f"{khung:%Y-%m-%d %H:%M}"]   # khung cố định của nhân bản → để máy plan tự giữ mốc chốt

    def chay_tep(ma, n):
        with open(f"{P.THU_MUC}/{ma}-chay.log", "a") as f:
            subprocess.run(["python3", PLAN, "--chay", "--tep", ma, "--nut", "--tu-dong", "--lenh", f"{LENH} · {vn():%H:%M %d/%m} · {n} camp", *gio_rieng],
                           stdout=f, stderr=f, env={**os.environ, "CLAUDE_SESSION_ID": "etp2-plan-tu-dong"})

    for ma in st["luot"]:                                          # lượt chết giữa chừng: chạy nốt đúng tệp cũ (dòng đã nhận có dấu claim, không tạo hai lần)
        f = f"{P.THU_MUC}/{ma}-chay.log"
        if not os.path.exists(f) or not any(l.startswith(("xong:", "⏹")) for l in open(f, errors="replace")): chay_tep(ma, len(json.load(open(f"{P.THU_MUC}/{ma}.json"))))
    dau = da_co() if "da_co" not in st else st["da_co"]
    ghi(tt="dang", luc=st.get("luc") or f"{vn():%H:%M}", khung=f"{khung:%Y-%m-%d %H:%M}", muc_tieu=muc_tieu, da_co=dau, ns=cfg["ns"], ly=None)
    ly = None
    while len(st["luot"]) < VONG:
        co = da_co(); thieu = muc_tieu - co
        if thieu <= 0: break
        if khung.date() == ngay and vn() >= khung - dt.timedelta(minutes=15): ly = "hết giờ trước khung"; break
        r = subprocess.run(["python3", PLAN, "--json", "--so", str(thieu), "--ns", f"{float(cfg['ns']):g}", "--muc", ",".join(f"{float(m):g}" for m in cfg["muc"])], capture_output=True, text=True, timeout=600)
        d = next((l for l in reversed(r.stdout.splitlines()) if l.startswith("{")), None)
        if not d: ly = "máy lập plan lỗi: " + (r.stderr or r.stdout).strip()[-200:]; break
        kq = json.loads(d)
        if not kq["plan"]: ly = "hết camp gốc đủ chuẩn (lãi 3 ngày, ROI đạt ngưỡng, mức ROAS chưa dùng)"; break
        ghi(luot=st["luot"] + [kq["tep"]]); chay_tep(kq["tep"], len(kq["plan"]))
        if da_co() <= co: ly = "vòng vừa rồi không tạo được camp nào"; break
    tong = da_co(); loi = []
    for ma in st["luot"]:
        f = f"{P.THU_MUC}/{ma}-ketqua.jsonl"
        if os.path.exists(f): loi += [k.get("loi") or "không rõ" for k in map(json.loads, open(f)) if not k.get("ok")]
    if tong < muc_tieu: ly = (ly or f"hết {VONG} vòng bù") + (f" · lỗi gần nhất: {str(loi[-1])[:160]}" if loi else "")
    ghi(tt="xong", xong=f"{vn():%H:%M}", tong=tong, loi=len(loi), ly=ly if tong < muc_tieu else None)
    import html
    bao(f"🤖 <b>Plan tự động</b>: {tong}/{muc_tieu} camp nhân bản ★ ROAS chạy {kh}" + (f" (🚀 tăng cường chợ tốt, thường {cfg['so']})" if tang else f" (📐 nhịp theo camp đang chạy, số cài {cfg['so']})" if theo_nhip else "") + f"\nMới tạo {tong - dau} · ${float(cfg['ns']):g}/camp · {st['luc']}–{st['xong']}" + (f"\n⚠ Thiếu {muc_tieu - tong}: {html.escape(st['ly'])}" if st["ly"] else ""))


def main_moi(xem=False, moi_ngay=False, tc=None, nh=None):
    nh = NHIP_NAY if nh is None else nh
    import cong as CG, html, urllib.request
    vn = lambda: dt.datetime.now(dt.timezone.utc).replace(tzinfo=None) + dt.timedelta(hours=7)
    doc = lambda k: json.loads(CG._q(f"select coalesce((select gia_tri::text from etp.cau_hinh where khoa = '{k}'), '{{}}')") or "{}")
    cfg = doc(KHOA_MOI)
    if not cfg and not moi_ngay: return print("chưa cài lịch Tạo mới")
    cfg = hop_le_moi(cfg)
    so_thuong = int(cfg["so"])
    if (tc or {}).get("bat"):   # tăng cường chợ tốt: số camp × hệ số + nâng tối đa creative / phim / dạng
        cfg = {**cfg, "so": so_tang(so_thuong, True, TC["he_so_moi"]), "toi_da": max(int(cfg["toi_da"]), int(TC["toi_da_moi"]))}
    if (nh or {}).get("ap") and (nh or {}).get("moi"): cfg = {**cfg, "so": int(nh["moi"])}   # nhịp theo camp đang chạy đang ÁP: số của nhịp thay số cài
    luc = CG._q(f"select to_char(luc at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD\"T\"HH24:MI:SS') from etp.cau_hinh where khoa = '{KHOA_MOI}'")
    cfg["luc"] = dt.datetime.fromisoformat(luc) if luc else None
    so = doc(KHOA_MOI_SO); v, ngay = viec_moi(cfg, so, vn(), bo_luc=moi_ngay)
    khung = dt.datetime.fromisoformat(so[ngay]["khung"]) if v == "chot" else luc_khung(vn().date(), 7)
    if xem: return print(json.dumps({"tao_moi": {"cai_dat": {**cfg, "luc": str(cfg["luc"])}, "viec": v, "ngay": ngay, "khung": str(khung), "so": so}}, ensure_ascii=False, indent=1))
    if not v: return
    bao = mo_dun("lich_gio", "lich-gio.py").bao_tg
    st = so.get(ngay) or {}
    kh = f"{khung:%H:%M %d/%m}"; ks = f"{khung:%Y-%m-%d %H:%M}"

    def ghi(**k):
        st.update(k); ds = doc(KHOA_MOI_SO); ds[ngay] = st; ds = dict(sorted(ds.items())[-30:])
        j = json.dumps(ds, ensure_ascii=False).replace("$J$", "")
        CG._q(f"insert into etp.cau_hinh (khoa, gia_tri, ghi, ai, luc) values ('{KHOA_MOI_SO}', $J${j}$J$::jsonb, 'sổ lượt Plan tạo mới tự động', 'plan-tu-dong.py', now())"
              f" on conflict (khoa) do update set gia_tri = excluded.gia_tri, luc = now()")

    camp = lambda: int(CG._q(f"select count(*) from etp.camp where {KHONG_DUP} and lich = timestamp '{ks}' at time zone 'Asia/Ho_Chi_Minh'") or 0)
    # phiếu hẹn khung này chưa ra camp, chưa lỗi, chưa bị bỏ hết ở Chờ lên — camp sắp có
    sap = lambda: int(CG._q(f"""select coalesce(sum(coalesce(cardinality(l.roas_ds), 1)), 0) from etp.phieu_len l where l.gio = '{ks}' and l.trang_thai <> 'loi'
        and coalesce(array_length(l.camp_ids, 1), 0) = 0
        and not (exists (select 1 from etp.cho_len c where c.phieu_id = l.id) and not exists (select 1 from etp.cho_len c where c.phieu_id = l.id and c.trang_thai <> 'bo'))""") or 0)

    if v == "chot":
        tong = camp(); cho_duyet = int(CG._q(f"select count(*) from etp.cho_len c join etp.phieu_len l on l.id = c.phieu_id where l.gio = '{ks}' and c.trang_thai = 'cho'") or 0)
        dung = int(CG._q(f"select count(*) from etp.phieu_len where gio = '{ks}' and trang_thai not in ('xong', 'loi')") or 0)
        ghi(tt="xong", tong=tong, cho_duyet=cho_duyet, xong=f"{vn():%H:%M %d/%m}")
        return bao(f"🌅 <b>Plan tạo mới tự động</b>: {tong}/{st.get('muc_tieu', cfg['so'])} camp mới hẹn {kh}"
                   + (f"\n⏳ {cho_duyet} creative còn chờ anh ✓ Duyệt ở Chờ lên" if cho_duyet else "") + (f"\n🔧 {dung} phiếu còn đang dựng" if dung else ""))
    if v == "lo":
        ghi(tt="lo", ly=st.get("ly") or f"máy không chạy được trong {cfg['gio_bam']}–{HAN_MOI}", xong=f"{vn():%H:%M}")
        return bao(f"⛔ <b>Plan tạo mới tự động</b> hôm nay KHÔNG gửi camp cho khung {kh}\nLý do: {html.escape(st['ly'])}")

    def giu(ly):
        if st.get("tt") != "giu" or st.get("ly") != ly: bao(f"⏸ <b>Plan tạo mới tự động</b> đang giữ, chưa gửi camp cho khung {kh}\n{html.escape(ly)}\nMáy thử lại mỗi 2 phút tới {HAN_MOI}. Muốn gửi ngay thì bấm tay ở ngăn Plan › Tạo mới.")
        ghi(tt="giu", ly=ly, luc=st.get("luc") or f"{vn():%H:%M}", khung=ks)

    pm = doc("plan_moi")
    if st.get("tt") == "dang" and st.get("gui_luc") and str(pm.get("ma") or "") >= f"moi-{st['gui_luc']}":   # lượt trước gửi xong mà chết trước khi ghi sổ → nhận plan đó
        return ghi(tt="cho", ma=pm["ma"], gui=sum(len(d.get("roas") or []) for d in pm.get("dong") or []), phim=len({d.get("cid") for d in pm.get("dong") or []}))
    ch = CG.doc_cau_hinh(); ch[CG.KHOA_CHI_LENH] = False          # "chỉ lên theo lệnh anh": lịch này chính là lệnh anh
    phanh = CG.chan_cua("tao_camp", ch) or ("ĐANG DỪNG LÊN CAMP MỚI" if ch.get("dung_camp_moi") else None)
    if phanh: return giu(phanh)
    if pm and not pm.get("xong"): return giu(f"plan Tạo mới {pm.get('ma')} (bấm tay) còn đang gửi phiếu — đợi xong")
    da_co = camp() + sap(); thieu = int(cfg["so"]) - da_co
    if thieu <= 0:
        ghi(tt="cho", luc=f"{vn():%H:%M}", khung=ks, muc_tieu=int(cfg["so"]), da_co=da_co, gui=0, phim=0, ly=None)
        return bao(f"🤖 <b>Plan tạo mới tự động</b>: khung {kh} đã có {da_co} camp (đủ trần {cfg['so']}), không gửi thêm")
    k = os.environ.get("MOS2_AGENT_TOKEN", "")
    if not k: return giu("thiếu MOS2_AGENT_TOKEN trên box3")
    gl = f"{vn():%Y%m%d%H%M%S}"
    ghi(tt="dang", luc=st.get("luc") or f"{vn():%H:%M}", khung=ks, muc_tieu=int(cfg["so"]), da_co=da_co, gui_luc=gl, ly=None)
    try:
        r = urllib.request.urlopen(urllib.request.Request(ETP2, data=json.dumps([k, tc_moi(cfg, thieu, khung, bool((tc or {}).get("bat")))]).encode(), method="POST",
                                                          headers={"content-type": "application/json"}), timeout=300)
        kq = json.load(r).get("kq") or {}
    except Exception as e: kq = {"loi": f"gọi etp2 lỗi: {e}"[:300]}
    if kq.get("loi"): return giu(kq["loi"])
    ghi(tt="cho", ma=kq.get("ma"), gui=kq.get("camp"), phim=kq.get("phim"), ly=None)
    bao(f"🤖 <b>Plan tạo mới tự động</b>: đã lập + xác nhận {kq.get('camp')} camp / {kq.get('phim')} phim cho khung {kh}"
        + (f" (🚀 tăng cường chợ tốt: trần {cfg['so']}, thường {so_thuong} · tối đa {cfg['toi_da']} creative / phim)" if cfg["so"] > so_thuong else "") + (f" (đã có {da_co})" if da_co else "")
        + f"\nCreative đang dựng → Chờ lên, anh ✓ Duyệt thì thành camp. Phim lỗi máy tự bù tới 05:30, {CHOT_MOI} phút trước giờ chạy báo số.")


if __name__ == "__main__":
    if "--tu-kiem" in sys.argv: tu_kiem()
    elif "--xem" in sys.argv: main(True)
    else:
        khoa = open("/run/etp-plan-tu-dong.lock", "w")
        try: fcntl.flock(khoa, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except OSError: sys.exit(0)      # lượt trước còn chạy
        main(moi_ngay="--moi-ngay" in sys.argv)
