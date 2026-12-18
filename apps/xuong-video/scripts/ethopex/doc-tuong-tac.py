#!/usr/bin/env python3
"""Đọc số tương tác bài post của camp Ethopex (#1977, anh 29/11/2026) → etp.bai_tuong_tac.
Ethopex API cấm cột tương tác, Page thuộc Ethopex → đọc trang bài bằng `br lookup` (hồ sơ .br-lookup KHÔNG đăng nhập, không dính tài khoản nào).
Không dùng htuan82: mở hàng trăm bài QC mỗi ngày bằng tài khoản thật là kiểu Facebook bắt checkpoint.
Lịch: bộ điều phối việc nền iMac 06:00 + 18:00 (#2023, anh 03/12/2026) — lượt sau trong ngày ghi đè dòng (bai, ngay) bằng số mới hơn.
Chạy trên iMac:  python3 doc-tuong-tac.py [--so N] [--xem]
  --so N   chỉ đọc N bài đầu (thử)     --xem  in ra, không ghi kho
Gặp tường đăng nhập 3 bài liền → dừng lượt (ghi 'chan'), KHÔNG đổi sang hồ sơ có đăng nhập.
tra-repo-ok: keo nội bộ br + psql, không có thư viện ngoài đọc bài FB không đăng nhập ổn định hơn trình duyệt thật"""
import json, re, subprocess, sys, time, datetime as dt, os

B = "root@167.233.241.16"; ENV = "cd /opt/earns-marketing-os-v2 && set -a; . ./.env.production; set +a"
BR = os.path.expanduser("~/bin/br"); LOOKUP = "/Users/htuan/Me/Earns/courseforge-demo/.br-lookup"

def sql(cau):
    r = subprocess.run(["ssh", B, f'{ENV}; psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -tA -F"\t" -f -'], input=cau, capture_output=True, text=True)
    if r.returncode: sys.exit(f"lỗi psql: {r.stderr.strip()[:300]}")
    return r.stdout.strip()

def so(t):
    t = t.replace(",", "").strip(); m = re.match(r"([\d.]+)\s*([KkM]?)", t)
    if not m: return None
    return int(float(m.group(1)) * {"": 1, "K": 1e3, "k": 1e3, "M": 1e6}[m.group(2)])

def doc(bai):
    p, _, b = bai.partition("_"); url = f"https://www.facebook.com/{p}/posts/{b}" if b else f"https://www.facebook.com/{bai}"
    r = subprocess.run([BR, "lookup", url], capture_output=True, text=True, timeout=90)
    try: d = json.loads(r.stdout.strip().splitlines()[-1])
    except Exception: return {"trang_thai": "loi", "ghi": (r.stderr or r.stdout).strip()[-200:]}
    t = d.get("text", "")
    m = re.search(r"All reactions:\s*([\d.,]+[KkM]?)", t)
    bl = re.search(r"([\d.,]+[KkM]?)\s+comments?\b", t); cs = re.search(r"([\d.,]+[KkM]?)\s+shares?\b", t)
    if m: return {"trang_thai": "ok", "cam_xuc": so(m.group(1)), "binh_luan": so(bl.group(1)) if bl else 0, "chia_se": so(cs.group(1)) if cs else 0}
    if "posts/" in d.get("url", "") and ("Like" in t and "Comment" in t):   # bài mở được, chưa ai bày tỏ cảm xúc
        return {"trang_thai": "ok", "cam_xuc": 0, "binh_luan": so(bl.group(1)) if bl else 0, "chia_se": so(cs.group(1)) if cs else 0}
    if "Log in" in t or "login" in d.get("url", ""): return {"trang_thai": "chan", "ghi": d.get("url", "")[:200]}
    return {"trang_thai": "loi", "ghi": (d.get("title") or d.get("url", ""))[:200]}

def main():
    a = sys.argv[1:]; xem = "--xem" in a; n = int(a[a.index("--so") + 1]) if "--so" in a else None
    # XOAY VÒNG (anh 18/12/2026 "bài viết và like của chúng show ra được" — lượt 18:00 18/12 Facebook bắt đăng nhập ở bài 154/495, bài nhà luôn đi trước
    # nên bài camp đội không bao giờ tới lượt): bài camp ACTIVE nhà + đội, bài CHƯA ĐỌC LẦN NÀO trước, rồi bài lâu chưa đọc nhất — lượt bị chặn giữa chừng
    # thì lượt sau đọc tiếp phần còn thiếu, mọi bài đều tới lượt
    ds = sql("""with b as (select bai_viet bai, count(*) n from etp.camp where trang_thai = 'ACTIVE' and coalesce(bai_viet, '') <> '' group by 1
        union all select bai_viet, count(*) from etp.camp_ngoai where trang_thai = 'ACTIVE' and coalesce(bai_viet, '') <> '' group by 1),
      g as (select bai, sum(n) n from b group by 1),
      d as (select bai, max(doc_luc) filter (where trang_thai = 'ok') ok_luc from etp.bai_tuong_tac group by 1)
      select g.bai from g left join d using (bai) order by d.ok_luc nulls first, g.n desc, g.bai""").splitlines()
    ds = ds[:n] if n else ds
    ngay = (dt.datetime.now(dt.timezone.utc) + dt.timedelta(hours=7)).date().isoformat()
    kq, chan_lien = [], 0
    print(f"đọc {len(ds)} bài post (camp ACTIVE nhà + đội, bài lâu chưa đọc trước), ngày VN {ngay}")
    try:
        for i, bai in enumerate(ds, 1):
            x = {"bai": bai, **doc(bai)}; kq.append(x)
            print(f"{i:>3}/{len(ds)} {bai} {x['trang_thai']} cảm xúc {x.get('cam_xuc', '–')} · bình luận {x.get('binh_luan', '–')} · chia sẻ {x.get('chia_se', '–')}", flush=True)
            chan_lien = chan_lien + 1 if x["trang_thai"] == "chan" else 0
            if chan_lien >= 3: print("⚠ Facebook bắt đăng nhập 3 bài liền → dừng lượt, không đổi hồ sơ"); break
            time.sleep(2)
    finally:
        subprocess.run([BR, "close", LOOKUP], capture_output=True)
    ok = sum(x["trang_thai"] == "ok" for x in kq)
    print(f"xong: {ok}/{len(kq)} đọc được · chặn {sum(x['trang_thai'] == 'chan' for x in kq)} · lỗi {sum(x['trang_thai'] == 'loi' for x in kq)}")
    if xem or not kq: return
    j = json.dumps(kq, ensure_ascii=False).replace("$J$", "")
    sql(f"insert into etp.bai_tuong_tac (bai, ngay, cam_xuc, binh_luan, chia_se, trang_thai, ghi) "
        f"select bai, '{ngay}', cam_xuc, binh_luan, chia_se, trang_thai, ghi from jsonb_to_recordset($J${j}$J$::jsonb) "
        f"as x(bai text, cam_xuc int, binh_luan int, chia_se int, trang_thai text, ghi text) "
        f"on conflict (bai, ngay) do update set cam_xuc = excluded.cam_xuc, binh_luan = excluded.binh_luan, chia_se = excluded.chia_se, "
        f"trang_thai = excluded.trang_thai, ghi = excluded.ghi, doc_luc = now()")
    print(f"đã ghi {len(kq)} dòng vào etp.bai_tuong_tac")

if __name__ == "__main__": main()
