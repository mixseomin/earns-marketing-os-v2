#!/usr/bin/env python3
"""CHỈ SỐ QUAN TÂM CỦA PHIM → etp.chi_so_phim (anh 03/12/2026: "Hệ thống phim của các nền tảng đều có chỉ số để đo mức độ quan tâm của người dùng
lượt xem, lượt like … lấy và lưu các chỉ số này lại để làm cơ sở chọn tiếp phim để lên camp").
Ethopex không có số này (API contents / movie/groups chỉ có mô tả, tập, chính sách) → đọc thẳng trang phim gốc, CHỈ ĐỌC, không đăng nhập:
  · ReelShort  /episodes/…          → collect_count (lưu vào danh sách) — điểm sao trên trang là của app, không lấy
  · DramaBox   /video|/drama|/ep/…  → bookInfo.viewCount (lượt xem) · followCount (theo dõi)   (dramabox.com + dramaboxdb.com)
  · NetShort   /episode/…           → totalLikeNums (thích) · totalChaseNums (theo dõi)          (/full-episodes/ và link rút gọn /base/n/ đổi về /episode/)
  Nguồn khác (flickreels, goodshort, youtube…) ghi loi = "nguồn chưa đọc được" để biết là chưa có số, không phải số 0.
Phạm vi: phim của etp.phim (đã / đang lên camp) trước, rồi thư viện Ethopex (etp.thu_vien_phim, phim mới 60 ngày) — mỗi phim tối đa một lần / 20 giờ,
mỗi lượt tối đa SO phim (dong-bo 10 phút gọi chay() → ~8.000 phim / ngày). Mỗi ngày một hàng / phim → view etp.chi_so_phim_moi có mức tăng 7 ngày.
Chạy tay: python3 chi_so_phim.py [--so N] [--thu <url>] [--cid 123,456 = đọc ngay các phim này]"""
import json, os, re, subprocess, sys, urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

SO, LUONG = 60, 8
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/130 Safari/537.36"


def q(s):
    r = subprocess.run(["psql", os.environ["DATABASE_URL"], "-qtA", "-v", "ON_ERROR_STOP=1", "-f", "-"], input=s, capture_output=True, text=True, timeout=300)
    if r.returncode: raise RuntimeError(r.stderr.strip()[-300:])
    return r.stdout.strip()


def _tai(url):
    with urllib.request.urlopen(urllib.request.Request(urllib.parse.quote(url, safe=":/?&=%#@+,;~"), headers={"user-agent": UA}), timeout=25) as r:
        return r.geturl(), r.read().decode("utf-8", "replace")


def _so(m):
    """số trên trang: 206656 · "74.9K" · "1.2M" (NetShort ghi rút gọn) → int"""
    if not m: return None
    v = m.group(1).strip().upper()
    nhan = {"K": 1e3, "M": 1e6, "B": 1e9}.get(v[-1:], 1)
    try: return int(round(float(v.rstrip("KMB").replace(",", "")) * nhan))
    except ValueError: return None


def doc(url):
    """→ dict chỉ số (nguon, luot_xem, thich, theo_doi, luu, diem, so_danh_gia) hoặc {'loi': …}."""
    h = urllib.parse.urlparse(url).netloc.lower()
    try:
        if "netshort" in h:
            if "/base/n/" in url:
                url, _ = _tai(url)
                if "404" in url: return {"nguon": "netshort", "loi": "link rút gọn chết (về 404)"}
            url = url.replace("/full-episodes/", "/episode/")
            _, s = _tai(url)
            s = s.replace('\\"', '"')
            kq = {"nguon": "netshort", "thich": _so(re.search(r'"totalLikeNums":"?([\d.,]+[KMB]?)', s)), "theo_doi": _so(re.search(r'"totalChaseNums":"?([\d.,]+[KMB]?)', s))}
        elif "reelshort" in h:
            _, s = _tai(url)
            # ratingValue / ratingCount trên trang là điểm CỦA APP (mọi phim cùng ~4.8 / 1,8 triệu) — không lấy
            kq = {"nguon": "reelshort", "luu": _so(re.search(r'"collect_count":(\d+)', s))}
        elif "dramabox" in h:
            _, s = _tai(url)
            b = re.search(r'"bookInfo":\{.{0,3000}?"viewCount":(\d+),"followCount":(\d+)', s, re.S)
            kq = {"nguon": "dramabox", "luot_xem": int(b.group(1)) if b else None, "theo_doi": int(b.group(2)) if b else None}
        else:
            return {"nguon": h.replace("www.", "").split(".")[0] or None, "loi": "nguồn chưa đọc được"}
    except urllib.error.HTTPError as e:
        return {"loi": f"HTTP {e.code}"}
    except Exception as e:
        return {"loi": type(e).__name__}
    if all(kq.get(k) is None for k in ("luot_xem", "thich", "theo_doi", "luu", "so_danh_gia")):
        kq["loi"] = "trang không có số (khuôn trang đổi?)"
    return kq


def chay(so=SO, ids=None):
    """ids = phim anh vừa mở mà chưa có số (etp2 ngăn phim / phiếu lên camp) → đọc NGAY, bỏ qua hàng đợi và mốc 20 giờ"""
    loc = f"where u.id in ({','.join(str(int(i)) for i in ids)})" if ids else "where c.luc is null or c.luc < now() - interval '20 hours'"
    ds = [l.split("|", 1) for l in q(f"""
        with ung as (
          select content_id::bigint id, url, 0 uu from etp.phim where url like 'http%'
          union all
          select content_id, url, 1 from etp.thu_vien_phim where url like 'http%' and (tao > now() - interval '60 days' {"or true" if ids else ""}))
        select distinct on (u.id) u.id || '|' || u.url from ung u
          left join (select content_id, max(luc) luc from etp.chi_so_phim group by 1) c on c.content_id = u.id
         {loc}
         order by u.id, u.uu""").splitlines() if "|" in l]
    # ưu tiên: phim etp.phim, rồi phim chưa đọc lần nào — sắp lại sau distinct
    uu = set(q("select content_id from etp.phim").split())
    da = set(q("select distinct content_id from etp.chi_so_phim").split())
    ds.sort(key=lambda x: (x[0] not in uu, x[0] in da))
    ds = ds[:so]
    if not ds: return {"chi_so_phim": 0}
    with ThreadPoolExecutor(LUONG) as ex:
        kq = list(ex.map(lambda x: (x, doc(x[1])), ds))
    rows = [{"content_id": int(x[0]), "url": x[1], **k} for x, k in kq]
    j = json.dumps(rows, ensure_ascii=False).replace("$", "")
    q(f"""insert into etp.chi_so_phim (content_id, url, nguon, luot_xem, thich, theo_doi, luu, diem, so_danh_gia, loi)
          select content_id, url, nguon, luot_xem, thich, theo_doi, luu, diem, so_danh_gia, loi
            from jsonb_to_recordset($J${j}$J$::jsonb) as r(content_id bigint, url text, nguon text, luot_xem bigint, thich bigint, theo_doi bigint,
                 luu bigint, diem numeric, so_danh_gia bigint, loi text)
        on conflict (content_id, ngay) do update set url = excluded.url, nguon = excluded.nguon, luot_xem = excluded.luot_xem, thich = excluded.thich,
          theo_doi = excluded.theo_doi, luu = excluded.luu, diem = excluded.diem, so_danh_gia = excluded.so_danh_gia, loi = excluded.loi, luc = now()""")
    return {"chi_so_phim": len(rows), "chi_so_phim_loi": sum(1 for r in rows if r.get("loi"))}


if __name__ == "__main__":
    if "--cid" in sys.argv:
        print(json.dumps(chay(ids=[int(x) for x in sys.argv[sys.argv.index("--cid") + 1].split(",")]), ensure_ascii=False))
    elif "--thu" in sys.argv:
        print(json.dumps(doc(sys.argv[sys.argv.index("--thu") + 1]), ensure_ascii=False))
    else:
        print(json.dumps(chay(int(sys.argv[sys.argv.index("--so") + 1]) if "--so" in sys.argv else SO), ensure_ascii=False))
