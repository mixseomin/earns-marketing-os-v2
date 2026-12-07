#!/usr/bin/env python3
"""CHỤP SỐ LẬP PLAN (anh 07/12/2026: "tìm thời điểm bấm Plan lên camp tối ưu nhất (sớm nhất) vì bước này dựa vào số liệu hiện tại của cả đội").
Plan nhân bản (plan-nhan-ban.py doc_du_lieu) chọn gốc theo 3 ngày đã khép (current_date-3 … current_date-1, ngày lật 07:00 VN) trên so_ngay (nhà) +
so_ngay_ngoai (Đội). Hai bảng đó bị ghi đè mỗi lượt đồng bộ → không biết sáng nay lúc H máy THẤY số 3 ngày ra sao. Mỗi lượt dong-bo.py (10 phút), CHỈ trong
khung 07:00–11:59 VN (UTC 0–4), ghi vào etp.plan_chup số 3 ngày từng camp ACTIVE có chi > 0 (cùng câu S3 của plan). CHỈ GHI SỔ — không lập plan, không đổi camp.
Dùng: plan_chup.py --xem [YYYY-MM-DD ngày VN]  → mỗi mốc chụp so với mốc cuối (11:5x): số gốc, gốc vào/ra, chi lệch, ROI lệch · --tu-kiem
tra-repo-ok: mã dán keo nội bộ trên sổ etp, không có thư viện ngoài thay được"""
import datetime as dt, json, os, subprocess, sys
GIO_UTC = (0, 1, 2, 3, 4)   # 07:00–11:59 VN
D = os.path.dirname(os.path.abspath(__file__))
CHI_MIN = float({x["khoa"]: x["gia_tri"] for x in json.load(open(os.path.join(D, "plan-nhan-ban-luat.json")))["luat"]}["goc_chi_min"])   # cùng sổ plan-nhan-ban.py
roi = lambda chi, thu: (thu - chi) / chi * 100 if chi else 0.0

def dam_bao_bang(q):
    q("""create table if not exists etp.plan_chup (luc timestamptz not null, camp_id bigint not null, doi boolean not null, chi numeric not null, thu numeric not null,
           primary key (luc, camp_id, doi));
         create index if not exists etp_plan_chup_ngay on etp.plan_chup (((luc at time zone 'Asia/Ho_Chi_Minh')::date))""")

def chay(q, luc=None):
    luc = luc or dt.datetime.now(dt.timezone.utc)
    if luc.hour not in GIO_UTC: return "ngoài khung"
    dam_bao_bang(q); n = 0
    for t, tn, doi in (("camp", "so_ngay", "false"), ("camp_ngoai", "so_ngay_ngoai", "true")):
        r = q(f"""insert into etp.plan_chup (luc, camp_id, doi, chi, thu)
            select '{luc.isoformat()}', s.camp_id, {doi}, s.chi, s.thu from (select camp_id, sum(chi) chi, sum(thu) thu from etp.{tn}
              where ngay >= current_date-3 and ngay < current_date group by 1) s join etp.{t} c using (camp_id)
            where c.trang_thai = 'ACTIVE' and c.content_id is not null and s.chi > 0 on conflict do nothing returning 1""")
        n += len([l for l in (r or "").splitlines() if l.strip()])
    return {"gio_vn": (luc.hour + 7) % 24, "camp": n}

def so_sanh(chup):
    """chup: [(luc, {(camp, doi): (chi, thu)})] theo giờ → mỗi mốc so mốc cuối, chỉ trên tập gốc (chi ≥ CHI_MIN, thu > chi)"""
    goc = lambda m: {k: v for k, v in m.items() if v[0] >= CHI_MIN and v[1] > v[0]}
    cuoi = goc(chup[-1][1]); out = []
    for luc, m in chup:
        g = goc(m); chung = g.keys() & cuoi.keys()
        out.append(dict(luc=luc, goc=len(g), vao=len(cuoi.keys() - g.keys()), ra=len(g.keys() - cuoi.keys()),
                        chi_lech=round(sum(abs(cuoi[k][0] - g[k][0]) for k in chung), 2),
                        roi_lech=round(max([abs(roi(*cuoi[k]) - roi(*g[k])) for k in chung] or [0]), 1)))
    return out

def xem(q, ngay=None):
    dam_bao_bang(q)
    ngay = ngay or q("select max((luc at time zone 'Asia/Ho_Chi_Minh')::date) from etp.plan_chup")
    if not ngay: print("etp.plan_chup chưa có dòng nào (máy chụp 07:00–11:59 VN)"); return
    chup = {}
    for l in (q(f"""select to_char(luc at time zone 'Asia/Ho_Chi_Minh','HH24:MI'), camp_id, doi, chi, thu from etp.plan_chup
                    where (luc at time zone 'Asia/Ho_Chi_Minh')::date = '{ngay}' order by luc""") or "").splitlines():
        a = l.split("|"); chup.setdefault(a[0], {})[(int(a[1]), a[2] == "t")] = (float(a[3]), float(a[4]))
    print(f"Số lập plan sáng {ngay} — mỗi mốc so với mốc cuối {max(chup)} (gốc = chi 3 ngày ≥ ${CHI_MIN:g} và thu > chi)")
    print(f"{'giờ VN':7}{'gốc':>5}{'thiếu':>7}{'thừa':>6}{'chi lệch $':>12}{'ROI lệch tối đa':>17}")
    for r in so_sanh(sorted(chup.items())):
        print(f"{r['luc']:7}{r['goc']:>5}{r['vao']:>7}{r['ra']:>6}{r['chi_lech']:>12}{r['roi_lech']:>16}đ")

def tu_kiem():
    a = {(1, False): (20.0, 30.0), (2, True): (12.0, 11.0)}; b = {(1, False): (22.0, 30.0), (2, True): (12.0, 13.0)}
    r = so_sanh([("07:00", a), ("11:50", b)])
    assert r[0]["goc"] == 1 and r[0]["vao"] == 1 and r[0]["ra"] == 0 and r[0]["chi_lech"] == 2.0, r
    assert r[1]["vao"] == 0 and r[1]["chi_lech"] == 0, r
    assert chay(lambda s: "", dt.datetime(2026, 12, 7, 6, tzinfo=dt.timezone.utc)) == "ngoài khung"
    print("plan_chup tự kiểm: đạt")

if __name__ == "__main__":
    if "--tu-kiem" in sys.argv: tu_kiem(); sys.exit(0)
    if "--xem" in sys.argv:
        sys.path.insert(0, D); import cong as CG
        a = [x for x in sys.argv[1:] if not x.startswith("--")]; xem(CG._q, a[0] if a else None)
