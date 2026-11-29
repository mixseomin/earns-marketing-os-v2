#!/usr/bin/env python3
"""Bù câu đọc hook cho bản thư viện dựng TRƯỚC khi máy ghi câu theo bản (anh 27/11/2026 #1911 "Tại sao ko có HOok").
  bu-vo.py <tv_id> ...      ghi thu_vien.chu_qc.vo + etp.cho_len.muc.vo (chỉ dòng chưa có vo)
Dựng lại ĐÚNG câu đã đọc khi chứng minh được, 0₫ (không gọi AI): sổ hook_phim của phim có đúng MỘT hook cho ngôn ngữ đó
(hook_phim lấy hook thứ N cho bản thứ N, sổ một hook = bản đã đọc là bản 0) và ghi chú bản có "giọng <kiểu>".
Không chứng minh được → NGHE LẠI video (tieng_goc.nghe, whisper iMac 0₫, vo.nguon = 'nghe') — #1972 anh 29/11/2026 "Show cả chữ trong VOICE"."""
import importlib.util, json, os, re, sys

D = os.path.dirname(os.path.abspath(__file__))
if not os.path.isdir(os.path.join(D, "..", "..", "..", "..", "..", "etp2")): os.environ.setdefault("ETP2_GOC", os.path.expanduser("~/Me/GitHub/etp2"))   # chạy từ bản sao kỹ sư: đọc sổ mẫu ở repo etp2 chính trên iMac
s_ = importlib.util.spec_from_file_location("anh_tinh", os.path.join(D, "anh-tinh.py")); AT = importlib.util.module_from_spec(s_); s_.loader.exec_module(AT)

def kieu_tu_ghi(ghi):
    m = re.search(r"giọng (\w+)\s*$", ghi or "")
    return m.group(1) if m and m.group(1) in AT.KIEU_GIONG else None
assert kieu_tu_ghi("mẫu:dt_anh_dong_logo · bản 1 · giọng thuong") == "thuong" and kieu_tu_ghi("không có") is None

ids = [int(x) for x in sys.argv[1:] if x.isdigit()]
if not ids: sys.exit(__doc__)
so = json.loads(AT.sql("select gia_tri::text from etp.cau_hinh where khoa = 'hook_phim'") or "{}")
rows = json.loads(AT.sql(f"select coalesce(json_agg(row_to_json(v)), '[]') from (select id, content_id, lang, ten, ghi, chu_qc->'vo' vo from etp.thu_vien where id in ({','.join(map(str, ids))})) v") or "[]")
import tieng_goc as TG   # NGHE LẠI VIDEO khi không dựng lại được câu (#1972 anh 29/11/2026 "Show cả chữ trong VOICE"): whisper trên iMac, 0₫

def vo_nghe(tv, f, lang, kieu, ly_do):
    if not f or not os.path.exists(f): print(f"tv{tv}: {ly_do}; không có tệp video trên máy này để nghe — không bù"); return None
    cau = TG.nghe(f, lang)
    if not cau: print(f"tv{tv}: {ly_do}; nghe video không thấy tiếng nói — không bù"); return None
    return {"cau": cau, "giong": kieu, "nguon": "nghe", "bu": "bu-vo.py nghe video " + __import__("time").strftime("%d/%m/%Y")}

fl = dict(l.split("\t", 1) for l in AT.sql(f"select substr(khoa, 3) || chr(9) || coalesce(muc->>'file', '') from etp.cho_len where khoa in ({','.join(repr(f'tv{i}') for i in ids)})").splitlines() if "\t" in l)
for r in rows:
    lang = (r["lang"] or "en")[:2].lower(); kieu = kieu_tu_ghi(r["ghi"]); ds = AT._ds_hook(so, r["content_id"], lang)
    if r["vo"]: print(f"tv{r['id']}: đã có câu đọc — giữ nguyên"); continue
    f = fl.get(str(r["id"])) or os.path.expanduser(f"~/.cache/ethopex/thu-vien/tv{r['id']}.mp4")
    if not kieu: vo = vo_nghe(r["id"], f, lang, None, "ghi chú không có 'giọng <kiểu>'")
    elif len([h for h in ds if h]) != 1 or not ds[0]: vo = vo_nghe(r["id"], f, lang, kieu, f"sổ hook phim có {len(ds)} hook")
    else: vo = {"cau": AT.cau_doc(lang, 0, kieu, r["ten"], ds[0].get("cau")), "giong": kieu, "mau": 0, "hook": ds[0], "bu": "bu-vo.py 27/11/2026"}
    if not vo: continue
    j = "$Q$" + json.dumps(vo, ensure_ascii=False).replace("$Q$", "") + "$Q$::jsonb"
    AT.sql(f"update etp.thu_vien set chu_qc = coalesce(chu_qc, '{{}}'::jsonb) || jsonb_build_object('vo', {j}) where id = {r['id']}")
    AT.sql(f"update etp.cho_len set muc = coalesce(muc, '{{}}'::jsonb) || jsonb_build_object('vo', {j}) where khoa = 'tv{r['id']}' and not (coalesce(muc, '{{}}'::jsonb) ? 'vo')")
    n = AT.sql(f"select string_agg('#' || id, ', ') from etp.cho_len where khoa = 'tv{r['id']}' and muc ? 'vo'")
    print(f"✓ tv{r['id']}: {vo['cau'][:90]} → Chờ lên {n or '(chưa có dòng)'}")
