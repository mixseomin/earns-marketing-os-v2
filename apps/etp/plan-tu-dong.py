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
  python3 apps/etp/plan-tu-dong.py --tu-kiem"""
import datetime as dt, fcntl, importlib.util as iu, json, os, subprocess, sys
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D)
KHOA, KHOA_SO = "plan_tu_dong", "plan_tu_dong_so"
MAC = {"bat": False, "gio_bam": "17:00", "khung": 22, "so": 80, "ns": 5, "muc": [1.0, 1.1, 1.2]}
VONG = 3                                    # lập + chạy tối đa 3 vòng: vòng 1 cả lượt, vòng 2–3 bù dòng lỗi
HAN_BAT_DAU = {22: "21:30", 7: "23:30"}     # sau giờ này không bắt đầu lượt mới (khung 22: camp tạo sau 21:50 sang khung hôm sau)
PLAN = os.path.join(D, "plan-nhan-ban.py")
LENH = 'lịch Plan tự động (anh lệnh 11/12/2026: "bấm Plan tạo camp nhân bản … tối đa 80 camp. Bấm xong thì tự duyệt luôn")'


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
    print("tự kiểm: đạt")


def main(xem=False):
    import cong as CG
    P = mo_dun("plan_nhan_ban", "plan-nhan-ban.py")
    vn = lambda: dt.datetime.now(dt.timezone.utc).replace(tzinfo=None) + dt.timedelta(hours=7)
    doc = lambda k: json.loads(CG._q(f"select coalesce((select gia_tri::text from etp.cau_hinh where khoa = '{k}'), '{{}}')") or "{}")
    cfg = doc(KHOA)
    if not cfg: return print("chưa cài lịch")
    cfg = hop_le(cfg)
    cfg["luc"] = dt.datetime.fromisoformat(CG._q(f"select to_char(luc at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD\"T\"HH24:MI:SS') from etp.cau_hinh where khoa = '{KHOA}'"))
    so = doc(KHOA_SO); v = viec(cfg, so, vn()); ngay = vn().date(); khung = luc_khung(ngay, cfg["khung"])
    if xem: return print(json.dumps({"cai_dat": {**cfg, "luc": str(cfg["luc"])}, "viec": v, "khung": str(khung), "so": so}, ensure_ascii=False, indent=1))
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
    muc_tieu = int(cfg["so"])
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
    if tong < muc_tieu and not ly: ly = f"còn {len(loi)} dòng lỗi sau {len(st['luot'])} vòng" + (f": {str(loi[-1])[:160]}" if loi else "")
    ghi(tt="xong", xong=f"{vn():%H:%M}", tong=tong, loi=len(loi), ly=ly if tong < muc_tieu else None)
    import html
    bao(f"🤖 <b>Plan tự động</b>: {tong}/{muc_tieu} camp nhân bản ★ ROAS chạy {kh}\nMới tạo {tong - dau} · ${float(cfg['ns']):g}/camp · {st['luc']}–{st['xong']}" + (f"\n⚠ Thiếu {muc_tieu - tong}: {html.escape(st['ly'])}" if st["ly"] else ""))


if __name__ == "__main__":
    if "--tu-kiem" in sys.argv: tu_kiem()
    elif "--xem" in sys.argv: main(True)
    else:
        khoa = open("/run/etp-plan-tu-dong.lock", "w")
        try: fcntl.flock(khoa, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except OSError: sys.exit(0)      # lượt trước còn chạy
        main()
