#!/usr/bin/env python3
"""NHẬP PHIM YOUTUBE LÊN ETHO — MỘT NƠI (anh 17/12/2026 "Phim đạt thì push lên ethopex cho mọi người có thể dùng chung").
Công cụ công khai Crawl movie › Add movie của Etho (POST /api/v2/movie/contents/crawl/add) — phim vào kho Etho, cả đội dùng được; chưa lên camp nào.
Hai đường gọi, cùng một hàm nhap():
  · bộ chấm (cham_youtube.chay) — phim bộ chấm cho ĐẠT tự nhập, duyet_ai = 'máy · bộ chấm đạt'
  · nút ✓ Duyệt etp2 (src/lib/actions/etp-phim-yt.ts nhapEtho) gọi CLI này
Chỉ nhập phim etp.phim_youtube.cham->>'ket' = 'dat' (bộ chấm: lớp tên + nhóm gốc). Ghi: phim_youtube 'da_nhap' + trung_etho, etp.thu_vien_phim (phiếu lên camp / plan
thấy ngay), etp.phim.nhom_goc đã chấm (cổng lên camp không chấm lại).
  python3 apps/etp/nhap_youtube.py <video_id> [--ai <người duyệt>]  |  --dat [N]: nhập N phim đạt chưa nhập   → in JSON {"ok": true, "cid": …} | {"loi": "…"}   (box3)"""
import json, os, re, subprocess, sys, urllib.error, urllib.request

MB = "https://api-multi-be.ethopex.dev"
MAY = "máy · bộ chấm đạt"

def qm(s):
    r = subprocess.run(["psql", os.environ["DATABASE_URL"], "-qtA", "-F", "\t", "-v", "ON_ERROR_STOP=1", "-f", "-"], input=s, capture_output=True, text=True, timeout=120)
    if r.returncode: raise RuntimeError(r.stderr.strip()[-300:])
    return r.stdout.strip()
def s_(v): return "null" if v is None else "$Q$" + str(v).replace("$Q$", "") + "$Q$"

def nhap(vid, ai=MAY):
    """→ {"ok": True, "cid": n} | {"loi": "…"} — phim chưa đạt bộ chấm / đã nhập thì không gọi Etho"""
    if not re.fullmatch(r"[\w-]{11}", vid or ""): return {"loi": "mã video sai"}
    r = qm(f"""update etp.phim_youtube set trang_thai = 'duyet', duyet_ai = {s_(ai)}, duyet_luc = now(), cap_nhat = now(), ly = null
               where video_id = '{vid}' and trang_thai in ('moi', 'duyet', 'bo', 'loi') and cham->>'ket' = 'dat' returning video_id""")
    if not r:
        x = qm(f"select trang_thai || E'\\t' || coalesce(cham->>'ket', '') || E'\\t' || coalesce(cham->>'ly', '') from etp.phim_youtube where video_id = '{vid}'")
        if not x: return {"loi": "không có phim này trong danh sách YouTube"}
        tt, ket, ly = (x.split("\t") + ["", ""])[:3]
        if tt in ("da_nhap", "cam"): return {"loi": "phim đã nhập lên Etho" if tt == "da_nhap" else "phim đang cấm (kênh dính bản quyền)"}
        return {"loi": f"bộ chấm {'loại' if ket == 'loai' else 'lỗi'}: {ly}" if ket else "phim chưa qua bộ chấm — máy chấm ở lượt quét kế (apps/etp/cham_youtube.py)"}
    def loi(ly):
        qm(f"update etp.phim_youtube set trang_thai = 'loi', ly = {s_(ly[:200])}, cap_nhat = now() where video_id = '{vid}'"); return {"loi": ly[:200]}
    T = qm("select gia_tri->>'access_token' from xv_khoa_ngoai where ten = 'ethopex'")
    if not T: return loi("thiếu khoá đăng nhập Ethopex trên máy chủ")
    rq = urllib.request.Request(MB + "/api/v2/movie/contents/crawl/add", data=json.dumps({"url": f"https://www.youtube.com/watch?v={vid}"}).encode(), method="POST",
                                headers={"authorization": "Bearer " + T, "content-type": "application/json", "user-agent": "mos2-etp"})
    try:
        with urllib.request.urlopen(rq, timeout=180) as h: ma, j = h.status, json.loads(h.read() or b"null")
    except urllib.error.HTTPError as e:
        ma = e.code
        try: j = json.loads(e.read() or b"null")
        except Exception: j = None
    except Exception as e: return loi(f"không gọi được Ethopex: {e}")
    d = j.get("data") if isinstance(j, dict) and isinstance(j.get("data"), dict) else j if isinstance(j, dict) else {}
    cid = int(d.get("content_id") or (d.get("existing") or {}).get("content_id") or 0)
    if ma >= 400 or not cid: return loi(f"Ethopex không nhận phim ({ma}{': ' + str(d.get('message'))[:160] if d.get('message') else ''})")
    mv = d.get("movie") or {}
    # phim Crawl không hiện trong danh sách thư viện thu_vien_phim.py đọc (is_ref=0, #244575) → ghi luôn etp.thu_vien_phim: phiếu lên camp / plan thấy tên + link YouTube ngay
    qm(f"""update etp.phim_youtube set trang_thai = 'da_nhap', trung_etho = {cid}, trung_kieu = 'nhap', ly = 'mã phim Etho #{cid}', cap_nhat = now() where video_id = '{vid}';
           insert into etp.thu_vien_phim (content_id, ten, locale, anh, url, tao) values ({cid}, {s_(mv.get('title'))}, {s_(mv.get('language') or 'en')}, {s_(mv.get('thumbnail'))},
             'https://www.youtube.com/watch?v={vid}', now()) on conflict (content_id) do nothing;
           insert into etp.phim (content_id, ten, nhom_goc) select {cid}, {s_(mv.get('title'))}, cham->>'nhom' from etp.phim_youtube where video_id = '{vid}' and cham->>'nhom' is not null
             on conflict (content_id) do update set nhom_goc = coalesce(etp.phim.nhom_goc, excluded.nhom_goc);""")
    return {"ok": True, "cid": cid}

def nhap_dat(so=None):
    """mọi phim bộ chấm cho ĐẠT mà chưa nhập (chờ duyệt / lỗi nhập lần trước < 3 lần trong ngày) → nhập, phim đông lượt xem trước → (đã nhập, lỗi)"""
    ds = qm("""select video_id from etp.phim_youtube where cham->>'ket' = 'dat' and trung_etho is null and trang_thai in ('moi', 'duyet', 'loi')
               order by luot_xem desc nulls last""").split()[:so]   # 'duyet' = lượt trước đứt giữa chừng
    ok, hong = 0, 0
    for vid in ds:
        k = nhap(vid)
        if k.get("ok"): ok += 1
        else: hong += 1
        print(f"{vid} → {'Etho #' + str(k['cid']) if k.get('ok') else 'lỗi: ' + k['loi']}", flush=True)
    print(f"nhập Etho phim đạt: {ok} phim · lỗi {hong}", flush=True)
    return ok, hong

if __name__ == "__main__":
    if "--dat" in sys.argv: nhap_dat(next((int(x) for x in sys.argv[sys.argv.index("--dat") + 1:][:1] if x.isdigit()), None))
    else:
        a = sys.argv[1:]; ai = a[a.index("--ai") + 1] if "--ai" in a and a.index("--ai") + 1 < len(a) else MAY
        print(json.dumps(nhap(a[0] if a else "", ai), ensure_ascii=False))
