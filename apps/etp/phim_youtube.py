#!/usr/bin/env python3
"""NGUỒN PHIM YOUTUBE CHƯA CÓ Ở ETHO (anh 13/12/2026: "tìm nguồn phim mới trên youtube"; "phim mới thì sẽ cần show ra etp2 trước để tao review trước").
Etho cho lên camp phim lấy từ YouTube (kho Etho có ~193 phim YouTube) và có công cụ công khai Crawl movie / Import movies để thêm phim.
Máy này CHỈ TÌM + ĐỀ XUẤT — không thêm phim nào lên Etho; phim chỉ được nhập sau khi anh ✓ Duyệt ở etp2 (bước nhập là việc riêng).

  · kênh: kênh của mọi phim YouTube đã vào kho Etho (oEmbed author_url) + kênh tìm thấy qua TU_KHOA (tìm YouTube, lọc video dài > 20 phút)
  · mỗi kênh: 25 video mới nhất (yt-dlp --flat-playlist, có thời lượng) + RSS kênh (ngày đăng + lượt xem 15 video mới nhất)
  · chỉ giữ bản dài ≥ TOI_THIEU_GIAY (bản full phim, không lấy shorts / tập lẻ), tên có mô-típ phim ngắn (MO_TIP, bỏ nhóm ON), đăng trong MOI_NGAY ngày
  · trùng kho Etho: (1) cùng mã video trong etp.thu_vien_phim.url, (2) cùng tên phim (chuẩn hoá) với phim bất kỳ nguồn nào trong kho,
    (3) phim còn lại đứng đầu theo lượt xem → hỏi Crawl movie của Etho (POST /api/v2/movie/contents/crawl — bước XEM TRƯỚC của nút Crawl movie,
    không thêm phim) tối đa KIEM_ETHO phim / lượt: exists=true → ghi trùng.
  · ghi etp.phim_youtube (giữ xem_dau / tim_thay lần đầu để tính tốc độ tăng lượt xem); etp2 › Theo phim đọc bảng này để anh duyệt.
chạy: python3 phim_youtube.py [--khong-etho]   (box3, cần yt-dlp; chỉ ĐỌC YouTube + xem trước Etho)
tra-repo-ok: phần nặng (đọc YouTube) dùng yt-dlp có sẵn; tệp này chỉ là keo nội bộ nối kho etp.* + API Etho của nhà"""
import concurrent.futures as cf, json, os, re, subprocess, sys, urllib.error, urllib.parse, urllib.request
import xml.etree.ElementTree as ET

TOI_THIEU_GIAY, MOI_KENH, KIEM_ETHO = 1500, 25, 40
# LỌC DẠNG PHIM NGẮN (quét thử 13/12/2026: 5.372 video dài chưa có ở Etho, phần lớn là phim lẻ Hollywood / Ấn Độ / Kinh Thánh / hành động — không phải phim ngắn Etho nhận):
# giữ tên có mô-típ phim ngắn, bỏ nhóm ồn; còn MOI_NGAY ngày đổ lại (ngày đăng từ RSS kênh), video không đọc được ngày chỉ giữ khi ≥ XEM_KHONG_NGAY lượt xem
MO_TIP = re.compile(r"billionaire|ceo|mafia|wife|husband|bride|groom|revenge|werewolf|alpha|luna|dragon|marr|pregnan|divorce|heir|tycoon|boss|fianc|daughter|mother|son-in-law"
                    r"|yerno|millonari|esposa|venganza|cheat|betray|reborn|queen|princess|\bdon\b|maid|cinderella|bab(y|ies)|nanny|grandma", re.I)
ON = re.compile(r"hindi|tamil|telugu|bibl|scripture|\((19|20)\d\d\)|documentary|anime|cartoon|trailer|reaction|recap", re.I)
MOI_NGAY, XEM_KHONG_NGAY = 60, 200_000
TU_KHOA = ["full movie short drama", "full drama billionaire", "[FULL] drama movie english", "full movie mafia drama", "full movie werewolf drama",
           "full movie ceo romance", "película completa drama corto", "minidrama full movie", "full movie revenge drama", "full movie cinderella drama"]
LOC_DAI = "EgIYAg%253D%253D"   # bộ lọc tìm kiếm YouTube: thời lượng > 20 phút
MB = "https://api-multi-be.ethopex.dev"
NS = {"a": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015", "m": "http://search.yahoo.com/mrss/"}

def qm(s):
    r = subprocess.run(["psql", os.environ["DATABASE_URL"], "-qtA", "-F", "\t", "-v", "ON_ERROR_STOP=1", "-f", "-"], input=s, capture_output=True, text=True, timeout=300)
    if r.returncode: raise RuntimeError(r.stderr.strip()[-300:])
    return r.stdout.strip()

def yd(url, n):
    try:
        r = subprocess.run(["yt-dlp", "--no-update", "--flat-playlist", "--playlist-end", str(n), "-J", url], capture_output=True, text=True, timeout=150)
        return json.loads(r.stdout) or {}
    except Exception:
        return {}

def chuan(t):
    t = re.sub(r"[\[【(（][^\]】)）]*[\]】)）]", " ", (t or "").lower())
    t = re.sub(r"\b(full( movie| drama| series)?|película completa|dub(bed)?|english|eng sub)\b", " ", t)
    return re.sub(r"[^a-z0-9áéíóúñü]+", " ", t).strip()

def kho_etho():
    ma, ten = {}, {}
    for l in qm("select content_id, coalesce(url,''), coalesce(ten,'') from etp.thu_vien_phim").splitlines():
        p = l.split("\t")
        if len(p) != 3: continue
        m = re.search(r"(?:v=|youtu\.be/|shorts/)([\w-]{11})", p[1])
        if m: ma[m.group(1)] = int(p[0])
        n = chuan(p[2])
        if len(n) >= 12: ten.setdefault(n, int(p[0]))
    return ma, ten

def trung(vid, title, ma, ten, dai):
    if vid in ma: return ma[vid], "ma"
    for s in [chuan(x) for x in re.split(r"[|｜—–:]", title)] + [chuan(title)]:
        if s in ten: return ten[s], "ten"
    ct = chuan(title)
    for k in dai:
        if k in ct: return ten[k], "ten"
    return None, None

def oembed(u):
    try:
        return json.load(urllib.request.urlopen("https://www.youtube.com/oembed?format=json&url=" + urllib.parse.quote(u), timeout=20)).get("author_url")
    except Exception:
        return None

def quet_kenh(k):
    d = yd(k.rstrip("/") + "/videos", MOI_KENH); cid = d.get("channel_id"); rss = {}
    if cid:
        try:
            x = ET.fromstring(urllib.request.urlopen("https://www.youtube.com/feeds/videos.xml?channel_id=" + cid, timeout=20).read())
            for en in x.findall("a:entry", NS):
                st = en.find(".//m:statistics", NS)
                rss[en.find("yt:videoId", NS).text] = (en.find("a:published", NS).text, int(st.get("views")) if st is not None else None)
        except Exception:
            pass
    out = []
    for e in d.get("entries") or []:
        if not e.get("id") or len(e["id"]) != 11: continue
        r = rss.get(e["id"], (None, None))
        out.append(dict(id=e["id"], ten=e.get("title") or "", kenh=d.get("channel") or d.get("uploader"), kenh_url=k, giay=e.get("duration"),
                        xem=r[1] or e.get("view_count"), ngay=r[0], nguon="kenh"))
    return k, d.get("channel") or d.get("uploader"), cid, out

def etho_crawl(T, vid):
    """bước XEM TRƯỚC của nút Crawl movie (Etho) — trả content_id khi phim đã có, 0 khi chưa; KHÔNG gọi /crawl/add"""
    rq = urllib.request.Request(MB + "/api/v2/movie/contents/crawl", data=json.dumps({"url": f"https://www.youtube.com/watch?v={vid}"}).encode(), method="POST",
                                headers={"authorization": "Bearer " + T, "content-type": "application/json", "user-agent": "mos2-etp"})
    d = json.load(urllib.request.urlopen(rq, timeout=120))
    d = d.get("data", d) if isinstance(d, dict) and "exists" not in d else d
    return (int(d.get("content_id") or (d.get("existing") or {}).get("content_id") or 0) or None) if d.get("exists") else 0

# KÊNH CẤM (anh 15/12/2026 "Phải block + cấm để ko dùng đến chúng" — phim lấy từ nguồn trả phí rồi đăng lên YouTube): etp.kenh_youtube.cam = lý do (migration 0529).
# Một câu SQL cho cả máy quét lẫn lệnh --ap-cam: mọi phim chưa nhập của kênh cấm → 'cam' (etp2 không duyệt / nhập được trạng thái này).
# KÍN THEO MẶC ĐỊNH (anh 15/12/2026 "vẫn giữ bộ lọc như chỉ làm phim Âu Mỹ"): phim chỉ nằm ở danh sách chờ duyệt khi kênh ĐÃ SOÁT bản quyền (soat_luc) VÀ nhóm gốc
# của kênh thuộc nhóm được chạy (cong.NHOM_DUOC — một nguồn với cổng lên camp). Kênh mới tìm thấy chưa soát → phim 'cam' kèm lý do, soát đạt thì tự trả về 'moi'.
import cong as _CG
LY_CHUA_SOAT, LY_NHOM = "kênh chưa soát bản quyền — soát đạt mới đề xuất", "kênh nhóm gốc '{}' — chỉ chạy phim Âu-Mỹ"
_KENH_DAT = f"k.cam is null and k.soat_luc is not null and coalesce(k.nhom_goc, '') in {_CG.SQL_NHOM_DUOC}"
SQL_AP_CAM = f"""with k as (select p.video_id, k.url, k.cam, k.soat_luc, k.nhom_goc, ({_KENH_DAT}) is true dat from etp.phim_youtube p left join etp.kenh_youtube k on k.url = p.kenh_url),
  c as (update etp.phim_youtube p set trang_thai = 'cam', cap_nhat = now(),
      ly = case when k.cam is not null then k.cam when k.soat_luc is null then '{LY_CHUA_SOAT}' else replace('{LY_NHOM.replace("'", "''")}', '{{}}', coalesce(k.nhom_goc, 'chưa rõ')) end
    from k where k.video_id = p.video_id and not k.dat and p.trang_thai in ('moi', 'duyet', 'bo', 'loi') returning p.video_id),
  m as (update etp.phim_youtube p set trang_thai = 'moi', ly = null, cap_nhat = now() from k where k.video_id = p.video_id and k.dat and p.trang_thai = 'cam' returning p.video_id)
  select (select count(*) from c) || ' ' || (select count(*) from m)"""
def ap_cam():
    c, m = qm(SQL_AP_CAM).split(); return int(c), int(m)

def main():
    cam = {l for l in qm("select url from etp.kenh_youtube where cam is not null").splitlines() if l}
    ma, ten = kho_etho(); dai = [k for k in ten if len(k) >= 20]
    yt = [l for l in qm("select url from etp.thu_vien_phim where url ~* 'youtu'").splitlines() if l]
    with cf.ThreadPoolExecutor(16) as ex:
        goc = [k for k in ex.map(oembed, yt) if k and k.startswith("http")]
    so_etho = {k: goc.count(k) for k in set(goc)}
    kenh = dict.fromkeys(so_etho, "etho")
    vids = {}
    def tim(q): return q, yd("https://www.youtube.com/results?search_query=" + urllib.parse.quote(q) + "&sp=" + LOC_DAI, 40)
    with cf.ThreadPoolExecutor(5) as ex:
        for q, d in ex.map(tim, TU_KHOA):
            for e in d.get("entries") or []:
                if not e.get("id") or len(e["id"]) != 11: continue
                vids[e["id"]] = dict(id=e["id"], ten=e.get("title") or "", kenh=e.get("channel"), kenh_url=e.get("channel_url"), giay=e.get("duration"), xem=e.get("view_count"), nguon="tim")
                if e.get("channel_url") and e["channel_url"] not in cam: kenh.setdefault(e["channel_url"], "tim")
    kenh = {k: v for k, v in kenh.items() if k not in cam}; vids = {i: v for i, v in vids.items() if v.get("kenh_url") not in cam}   # kênh cấm: không quét, không đề xuất
    print(f"kênh: {len(so_etho)} từ kho Etho + {len(kenh) - len(so_etho)} tìm thấy · video từ tìm kiếm: {len(vids)}", flush=True)
    kq_kenh = []
    with cf.ThreadPoolExecutor(8) as ex:
        for i, (k, tk, cid, out) in enumerate(ex.map(quet_kenh, sorted(kenh)), 1):
            kq_kenh.append(dict(url=k, ten=tk, kenh_id=cid, nguon=kenh[k], so=so_etho.get(k, 0), loi=None if out else "không đọc được danh sách video"))
            for v in out:
                o = vids.get(v["id"], {}); o.update({a: b for a, b in v.items() if b is not None}); vids[v["id"]] = o
            if i % 50 == 0: print(f"  đã quét {i}/{len(kenh)} kênh", flush=True)
    ds, moc = [], (__import__("datetime").datetime.utcnow() - __import__("datetime").timedelta(days=MOI_NGAY)).strftime("%Y-%m-%d")
    for v in vids.values():
        if (v.get("giay") or 0) < TOI_THIEU_GIAY: continue
        if not MO_TIP.search(v["ten"]) or ON.search(v["ten"] + " " + (v.get("kenh") or "")): continue
        if (v.get("ngay") or "")[:10] < moc if v.get("ngay") else (v.get("xem") or 0) < XEM_KHONG_NGAY: continue
        v["trung"], v["kieu"] = trung(v["id"], v["ten"], ma, ten, dai); ds.append(v)
    j = json.dumps(kq_kenh, ensure_ascii=False).replace("$J$", "")
    qm(f"""insert into etp.kenh_youtube (url, ten, kenh_id, nguon, so_phim_etho, quet_luc, loi)
           select url, ten, kenh_id, nguon, so, now(), loi from jsonb_to_recordset($J${j}$J$::jsonb) as x(url text, ten text, kenh_id text, nguon text, so int, loi text)
           on conflict (url) do update set ten = coalesce(excluded.ten, etp.kenh_youtube.ten), kenh_id = coalesce(excluded.kenh_id, etp.kenh_youtube.kenh_id),
             nguon = case when excluded.nguon = 'etho' then 'etho' else etp.kenh_youtube.nguon end, so_phim_etho = excluded.so_phim_etho, quet_luc = now(), loi = excluded.loi""")
    j = json.dumps(ds, ensure_ascii=False).replace("$J$", "")
    qm(f"""insert into etp.phim_youtube (video_id, ten, kenh, kenh_url, thoi_luong, luot_xem, xem_dau, dang_luc, nguon, trung_etho, trung_kieu)
           select id, ten, kenh, kenh_url, giay, xem, xem, ngay::timestamptz, nguon, trung, kieu
           from jsonb_to_recordset($J${j}$J$::jsonb) as x(id text, ten text, kenh text, kenh_url text, giay int, xem bigint, ngay text, nguon text, trung bigint, kieu text)
           on conflict (video_id) do update set ten = excluded.ten, kenh = coalesce(excluded.kenh, etp.phim_youtube.kenh), thoi_luong = coalesce(excluded.thoi_luong, etp.phim_youtube.thoi_luong),
             luot_xem = coalesce(excluded.luot_xem, etp.phim_youtube.luot_xem), xem_dau = coalesce(etp.phim_youtube.xem_dau, excluded.luot_xem),
             dang_luc = coalesce(etp.phim_youtube.dang_luc, excluded.dang_luc), cap_nhat = now(),
             trung_etho = coalesce(etp.phim_youtube.trung_etho, excluded.trung_etho), trung_kieu = coalesce(etp.phim_youtube.trung_kieu, excluded.trung_kieu)""")
    n_cam, n_mo = ap_cam()
    print(f"lọc kênh (cấm {len(cam)} kênh · chưa soát · ngoài nhóm được chạy): {n_cam} phim chuyển sang cấm, {n_mo} phim trả về chờ duyệt", flush=True)
    if "--khong-etho" not in sys.argv:
        T = qm("select gia_tri->>'access_token' from xv_khoa_ngoai where ten='ethopex'")
        can = [l for l in qm(f"""select video_id from etp.phim_youtube where trung_etho is null and etho_kiem_luc is null and trang_thai = 'moi'
                                  order by luot_xem desc nulls last limit {KIEM_ETHO}""").splitlines() if l]
        co = 0
        for vid in can:
            try:
                cid = etho_crawl(T, vid)
            except Exception as e:
                print(f"  Crawl movie lỗi {vid}: {str(e)[:120]}", flush=True); continue
            if cid: co += 1
            qm("update etp.phim_youtube set etho_kiem_luc = now()" + (f", trung_etho = {int(cid)}, trung_kieu = 'etho'" if cid else "") + f" where video_id = '{vid}'")
        print(f"Crawl movie (xem trước) soát {len(can)} phim đứng đầu: {co} đã có ở Etho", flush=True)
    r = qm("select count(*), count(*) filter (where trung_etho is null), count(*) filter (where trung_etho is null and etho_kiem_luc is not null) from etp.phim_youtube").split("\t")
    print(f"etp.phim_youtube: {r[0]} phim dài · chưa có ở Etho {r[1]} (đã soát bằng Crawl movie {r[2]})", flush=True)
    # BỘ CHẤM TRƯỚC KHI DUYỆT (anh 17/12/2026 "bộ chấm phim Youtube cần chạy để review trước khi đẩy lên"): phim mới vào danh sách chờ duyệt chấm ngay trong lượt quét
    import cham_youtube as CY; CY.chay()

if __name__ == "__main__":
    if "--ap-cam" in sys.argv: print("%d phim chuyển sang cấm · %d phim trả về chờ duyệt" % ap_cam())
    else: main()
