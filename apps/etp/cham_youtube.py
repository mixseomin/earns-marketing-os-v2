#!/usr/bin/env python3
"""BỘ CHẤM PHIM YOUTUBE TRƯỚC KHI NHẬP ETHO (anh 17/12/2026 "bộ chấm phim Youtube cần chạy để review trước khi đẩy lên").
Phim YouTube chờ duyệt (etp.phim_youtube trang_thai 'moi') chưa có mã Etho nên không đi qua bộ chấm phim thư viện — trước đây anh duyệt chỉ nhìn tên + lượt xem,
cổng nhóm gốc chỉ chạy SAU khi đã nhập lên Etho. Nay mỗi phim chấm đủ hai lớp TRƯỚC khi anh thấy nút ✓ Duyệt ở etp2:
  1. TÊN ($0) — luat_ten_phim.cham_ten: tên gợi dục / cấm kỵ, phim sói → LOẠI; còn lại cộng điểm tiếng + thể loại (cùng bảng chon-phim-moi.py)
  2. NHÓM GỐC (AI ảnh, donk → ckey) — nhom_goc.cham_anh trên poster YouTube + 3 khung 25/50/75% phim: ngoài cong.NHOM_DUOC → LOẠI
Ghi etp.phim_youtube.cham {ket dat|loai|loi, ly, diem, diem_ct, the_loai, nhom, nhom_ly, chi} + cham_luc. 'loi' (AI hỏng) → lượt sau chấm lại.
Phim ĐẠT tự nhập lên Etho (nhap_youtube.nhap_dat, anh 17/12/2026 "Phim đạt thì push lên ethopex") — ghi luôn nhom_goc đã chấm vào etp.phim — cổng lên camp không trả tiền chấm lại.
Trần TRAN_VND mỗi lượt (luật chi < 5.000₫ tự chạy); --het bỏ trần (chỉ khi anh duyệt khoản đó).
  python3 apps/etp/cham_youtube.py [--lai] [--het] [--xem] [video_id …]     (box3; phim_youtube.py gọi chay() sau mỗi lượt quét)
  --lai: chấm lại cả phim đã chấm · --xem: chỉ in, không ghi, không gọi AI"""
import concurrent.futures as cf, json, os, subprocess, sys, urllib.error, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import luat_ten_phim as LT, nhom_goc as NG, cong as CG

TRAN_VND = 4900
SONG_SONG = 6

def qm(s):
    r = subprocess.run(["psql", os.environ["DATABASE_URL"], "-qtA", "-F", "\t", "-v", "ON_ERROR_STOP=1", "-f", "-"], input=s, capture_output=True, text=True, timeout=120)
    if r.returncode: raise RuntimeError(r.stderr.strip()[-300:])
    return r.stdout.strip()

def poster(vid): return f"https://i.ytimg.com/vi/{vid}/hqdefault.jpg"

def co_anh(u):
    """ảnh YouTube còn không — video gỡ / riêng tư thì ảnh bìa 404 (lượt đầu 17/12/2026 cả lượt chết vì một ảnh 404 trong ai_chu)"""
    try: urllib.request.urlopen(urllib.request.Request(u, method="HEAD", headers={"user-agent": "Mozilla/5.0"}), timeout=20); return True
    except urllib.error.HTTPError as e:
        if e.code == 404: return False
        raise

def mot(vid, ten, xem=False):
    """→ dict cham (chưa ghi)"""
    ly, diem, ct, tl = LT.cham_ten(ten)
    if ly: return {"ket": "loai", "ly": ly, "lop": "ten", "chi": 0}
    kq = {"diem": diem, "diem_ct": ct, "the_loai": tl}
    if xem: return {**kq, "ket": "xem", "ly": "qua lớp tên — chưa chấm nhóm gốc (--xem)", "chi": 0}
    if not co_anh(poster(vid)): return {**kq, "ket": "loai", "ly": "video YouTube không còn (ảnh bìa 404 — đã gỡ / riêng tư)", "lop": "video", "chi": 0}
    canh = [u for u in NG.canh_youtube(vid) if co_anh(u)]
    a, chi, nly = NG.cham_anh(ten, [poster(vid)] + canh, f"poster + {len(canh)} cảnh" if canh else "poster", chi_donk=True)   # chỉ donk, không lùi tuyến (anh 17/12/2026)
    if not a: return {**kq, "ket": "loi", "ly": f"chấm nhóm gốc hỏng: {str(nly)[:160]}", "chi": chi}
    kq.update(nhom=a["nhom"], nhom_ly=nly, chi=chi)
    if a["nhom"] not in CG.NHOM_DUOC: return {**kq, "ket": "loai", "ly": f"nhóm gốc '{a['nhom']}' — chỉ chạy {' · '.join(CG.NHOM_DUOC)}", "lop": "nhom"}
    return {**kq, "ket": "dat", "ly": f"đạt · {diem} điểm · nhóm {a['nhom']}"}

def an_toan(vid, ten, xem):
    """một phim hỏng (mạng, ảnh, AI) → 'loi' cho phim đó, lượt chấm vẫn chạy tiếp; lượt sau chấm lại"""
    try: return mot(vid, ten, xem)
    except Exception as e: return {"ket": "loi", "ly": f"chấm hỏng: {type(e).__name__}: {str(e)[:150]}", "chi": 0}

def ghi(vid, c):
    j = json.dumps(c, ensure_ascii=False).replace("$J$", "")
    qm(f"update etp.phim_youtube set cham = $J${j}$J$::jsonb, cham_luc = now() where video_id = '{vid}'")

def chay(ids=None, lai=False, het=False, xem=False):
    """chấm phim chờ duyệt chưa chấm (hoặc lỗi lượt trước); phim đông lượt xem trước → (đã chấm, tổng ₫, còn lại)"""
    dk = f"video_id in ({', '.join(repr(i) for i in ids)})" if ids else \
         ("trang_thai = 'moi'" + ("" if lai else " and (cham_luc is null or cham->>'ket' = 'loi')"))
    ds = [l.split("\t", 1) for l in qm(f"select video_id, ten from etp.phim_youtube where {dk} order by luot_xem desc nulls last").splitlines() if l]
    tong, xong, dem = 0, 0, {}
    for i in range(0, len(ds), SONG_SONG):
        if tong >= TRAN_VND and not het and not xem: break
        lo = ds[i:i + SONG_SONG]
        with cf.ThreadPoolExecutor(SONG_SONG) as ex:
            for (vid, ten), c in zip(lo, ex.map(lambda d: an_toan(d[0], d[1], xem), lo)):
                tong += c.get("chi") or 0; xong += 1; dem[c["ket"]] = dem.get(c["ket"], 0) + 1
                print(f"{vid} {c['ket']:4} {c.get('chi', 0):>4}₫ · {ten[:60]} · {c['ly']}", flush=True)
                if not xem: ghi(vid, c)
    con = len(ds) - xong
    print(f"chấm {xong} phim YouTube ({', '.join(f'{k} {v}' for k, v in dem.items()) or 'không có phim cần chấm'}) · {tong}₫"
          + (f" · còn {con} phim chưa chấm (chạm trần {TRAN_VND}₫/lượt — chạy lại hoặc --het khi anh duyệt)" if con else ""), flush=True)
    # PHIM ĐẠT LÊN ETHO (anh 17/12/2026 "Phim đạt thì push lên ethopex cho mọi người có thể dùng chung"): chấm xong là nhập mọi phim đạt chưa nhập
    if not xem:
        import nhap_youtube as NY; NY.nhap_dat()
    return xong, tong, con

if __name__ == "__main__":
    import re
    chay([a for a in sys.argv[1:] if re.fullmatch(r"[\w-]{11}", a)] or None, "--lai" in sys.argv, "--het" in sys.argv, "--xem" in sys.argv)
