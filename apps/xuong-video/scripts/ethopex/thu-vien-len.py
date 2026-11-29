#!/usr/bin/env python3
"""ĐƯA BẢN TRONG THƯ VIỆN LÊN THÀNH CREATIVE ETHOPEX (anh 29/10/2026 — vòng phản hồi của máy sinh kể chuyện). Chạy trên iMac (len-creative cần Vision macOS).
Bản kể chuyện VideoExpress nằm ở etp.thu_vien (sẵn sàng, đã có người xem qua ở tab Thư viện) → len-creative.py (kho + chữ QC + bulk-jobs + studio + cổng chữ)
→ ghi creative_id + trạng thái da_len vào etp.thu_vien. Từ đó tab Thư viện hiện số chạy thật của bản đó, hàng đợi máy sinh (hang-ke-chuyen.mts) tính thắng / thua
của kể chuyện theo phim. KHÔNG lên camp — lên camp (nhan-ban.py --creative) vẫn chờ lệnh anh.
Dùng: python3 thu-vien-len.py <id thư viện…>      (id = số sau "tv" trong link ?tvx=tv<id>)"""
import json, os, subprocess, sys, time
D = os.path.dirname(os.path.abspath(__file__)); B = "root@167.233.241.16"; C = os.path.expanduser("~/.cache/ethopex")
PSQL = "cd /opt/earns-marketing-os-v2 && set -a; . ./.env.production; set +a; psql \"$DATABASE_URL\" -tAq"

def sql(q):
    return subprocess.run(["ssh", B, PSQL], input=q, capture_output=True, text=True, check=True).stdout.strip()

ids = [int(x) for x in sys.argv[1:] if x.isdigit()]
if not ids: sys.exit(__doc__)
rows = json.loads(sql(f"select coalesce(json_agg(row_to_json(v)), '[]') from (select id, content_id, dang, lang, ten, video, giay, creative_id, trang_thai, ghi, chu_qc->>'chu_dau' chu_dau, coalesce((chu_qc->>'lop_free')::boolean, false) lop_free, chu_qc->'vo' vo from etp.thu_vien where id in ({','.join(map(str, ids))})) v") or "[]")
lo, tm = [], os.path.join(C, "thu-vien"); os.makedirs(tm, exist_ok=True)
# CỔNG CHỜ ANH DUYỆT TRƯỚC KHI LÊN (anh 27/11/2026, cho_len.py): bản đang chờ thì không tải lại video mỗi nhịp; bản anh bỏ / đã lên thì ghi đúng trạng thái
cl = {}
for l in sql(f"select 'tv' || substr(khoa, 3) || chr(9) || trang_thai || chr(9) || coalesce(creative_id::text, '') || chr(9) || id from etp.cho_len where khoa in ({','.join(repr(f'tv{i}') for i in ids)})").splitlines():
    k_, t_, c_, i_ = (l.split("\t") + ["", "", "", ""])[:4]; cl[k_] = (t_, c_, i_)
moi = 0   # số creative vừa tạo → gọi đồng bộ kho ngay (anh 25/11/2026: tìm #114887 trên etp2 "Không dòng nào khớp" vì kho etp.creative chờ nhịp 10 phút)
for r in rows:
    if r["creative_id"]: print(f"tv{r['id']}: đã là creative #{r['creative_id']} — bỏ qua"); continue
    if r["trang_thai"] != "san_sang" or not r["video"]: print(f"tv{r['id']}: trạng thái {r['trang_thai']} — chỉ đưa bản sẵn sàng"); continue
    t_, c_, i_ = cl.get(f"tv{r['id']}", ("", "", ""))
    if t_ in ("cho", "dang_len"): print(f"⏸ tv{r['id']}: chờ anh duyệt trước khi lên (etp2 › Camp › Chờ lên #{i_}{' — đang lên' if t_ == 'dang_len' else ''})"); continue
    if t_ == "bo":   # anh bỏ = quyết định, không phải hỏng: thư viện về "loại" để máy sinh không bốc lại rồi đếm hỏng 3 nhịp giao Huy (27/11/2026 tv5792)
        sql(f"update etp.thu_vien set trang_thai = 'loai', ghi = 'anh bỏ ở etp2 › Chờ lên #{int(i_)}', cap_nhat = now() where id = {r['id']} and trang_thai = 'san_sang' and creative_id is null")
        print(f"⊘ tv{r['id']}: anh bỏ ở etp2 › Chờ lên #{i_} — thư viện về loại"); continue
    if t_ == "da_len" and c_:
        sql(f"update etp.thu_vien set creative_id = {int(c_)}, trang_thai = 'da_len', cap_nhat = now() where id = {r['id']} and creative_id is null")
        print(f"✓ tv{r['id']} → creative #{c_} (đã lên sau khi anh duyệt, Chờ lên #{i_})"); continue
    f = os.path.join(tm, f"tv{r['id']}.mp4")
    subprocess.run(["curl", "-sSfL", "-o", f, r["video"]], check=True)
    if not r.get("vo"):   # máy dựng không ghi được câu đọc → nghe lại chính video (#1972 anh 29/11/2026 "Show cả chữ trong VOICE"; whisper iMac 0₫) — etp2 › Chờ lên luôn có chữ để soát từ cấm AdSense
        try:
            sys.path.insert(0, D); import tieng_goc
            c_ = tieng_goc.nghe(f, r["lang"])
            if c_:
                r["vo"] = {"cau": c_, "giong": None, "nguon": "nghe", "bu": "thu-vien-len nghe video"}
                sql(f"update etp.thu_vien set chu_qc = coalesce(chu_qc, '{{}}'::jsonb) || jsonb_build_object('vo', $Q${json.dumps(r['vo'], ensure_ascii=False).replace('$Q$', '')}$Q$::jsonb) where id = {r['id']}")
        except Exception as e: print(f"⚠ tv{r['id']}: nghe câu đọc không được ({e}) — Chờ lên sẽ báo thiếu câu đọc")
    lo.append({"tv": r["id"], "content_id": r["content_id"], "lang": r["lang"] or "en", "ten": r["ten"], "tu": 0, "den": round(float(r["giay"] or 0), 1), "file": f, "lo": "tv", "dang": r["dang"] or "kể chuyện", "goi_y": r.get("ghi") or "",   # goi_y: ghi chú bản dựng (vd "PO.5") → len-creative chọn đúng công thức trong sổ mẫu
 **({"chu_dau": r["chu_dau"]} if r.get("chu_dau") else {}), **({"lop_free": True} if r.get("lop_free") else {}),
 **({"vo": r["vo"]} if r.get("vo") else {})})   # ATT: primary text đầu (chu-qc.py) · vo: câu đọc hook (anh-tinh.gan_vo) → etp2 › Chờ lên hiện câu đọc 3s đầu (#1911)
if not lo: sys.exit("không có bản nào để đưa lên")
# MỖI DẠNG MỘT LÔ (29/10/2026: thư viện có thêm kiểu dựng 0đ kieu-moi.py — "chọn phe", "bình luận"…): len-creative ghi dạng cho cả lô → tách lô theo dạng của từng bản
nhom = {}
for x in lo: nhom.setdefault(x["dang"], []).append(x)
for gi, (dang, lo) in enumerate(nhom.items()):
    # + giây + mã tiến trình (08/11/2026: dòng ATT và PD gọi cùng phút → cùng mã tv08110220, tệp ghi studio của PD đè ATT → creative #83740 "CHƯA ghi vào studio")
    ma = "tv" + time.strftime("%d%m%H%M%S") + f"p{os.getpid() % 1000}" + (f"-{gi}" if gi else "")
    lf = os.path.join(tm, f"lo-{ma}.json"); json.dump(lo, open(lf, "w"), ensure_ascii=False, indent=1)
    # --da-soat: người đã xem video ở tab Thư viện trước khi chọn đưa lên (đúng nghĩa cờ của len-creative — soát từng đoạn trước khi gọi)
    r_ = subprocess.run(["python3", os.path.join(D, "len-creative.py"), lf, ma, dang, "--da-soat"], env={**os.environ, "ETP_KHONG_CAT": "1"})
    # đọc len.json kể cả khi len-creative trả mã lỗi ở bước phụ sau cùng (tờ review…): creative đã tạo thì phải ghi vào thư viện, không để nhịp sau tạo trùng
    if not os.path.exists(os.path.join(C, "ra", ma, "len.json")): print(f"✗ {dang}: len-creative không ra len.json (mã {r_.returncode})"); continue
    kq = json.load(open(os.path.join(C, "ra", ma, "len.json")))
    # khớp theo PHIM (29/10/2026: len.json KHÔNG có trường den → khớp theo độ dài luôn trượt, tạo được creative mà báo "không tạo được" → nhịp sau tạo trùng);
    # mỗi phim một bản trong lô thì chỉ cần phim; nhiều bản cùng phim thì lấy lần lượt theo thứ tự, không dùng lại một dòng kết quả hai lần
    da = set()
    for x in lo:
        l = next((k for i, k in enumerate(kq) if i not in da and k.get("tv") == x["tv"]), None) or next((k for i, k in enumerate(kq) if i not in da and not k.get("tv") and str(k.get("content_id")) == str(x["content_id"])), {})
        if l: da.add(kq.index(l))
        cr = l.get("creative_id")
        if cr and l.get("ok", True) and not l.get("loi"):
            sql(f"update etp.thu_vien set creative_id = {int(cr)}, trang_thai = 'da_len', cap_nhat = now() where id = {x['tv']}")
            print(f"✓ tv{x['tv']} → creative #{cr} (chấm Sạch thì nhịp ethopex tự lên camp KT $1 — anh 29/10/2026)")
            moi += 1
        elif l.get("cho_anh"): print(f"⏸ tv{x['tv']}: chờ anh duyệt trước khi lên — {l.get('loi')}")
        else: print(f"✗ tv{x['tv']}: {l.get('loi') or 'không tạo được creative'}")
if moi:   # creative mới vào kho etp.creative ngay → etp2 (Chờ duyệt / tìm số) hiện trong ~2 phút, không chờ nhịp 10 phút
    subprocess.run(["ssh", B, "systemctl start --no-block etp-dong-bo"], capture_output=True)
# dọn bản đầu vào tải lại được (tv*.mp4, tập tải về) — anh 15/11/2026: iMac cấm đầy ổ; don-kho.py giữ bản ra + tệp dưới 24 giờ
subprocess.run(["python3", os.path.join(D, "don-kho.py")])
