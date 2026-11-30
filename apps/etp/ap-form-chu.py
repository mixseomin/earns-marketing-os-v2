#!/usr/bin/env python3
"""ĐƯA MỌI CREATIVE NHÀ VỀ FORM CHỮ CỐ ĐỊNH (anh 24/11/2026: "Form đúng phải thế này !!" + "Tao cấm mày tự viết + sửa chỗ đó trong mọi phim, mọi camp").
Form = apps/etp/form-chu.json (một nguồn: chu-qc.py tạo creative mới cũng đọc tệp này).
  · đọc mọi creative trên Ethopex (GET /api/v1/creatives, đủ trang), chỉ giữ creative của CHÍNH tài khoản token (user_id trong JWT) — creative đội không đụng
  · creative lệch form → PATCH /api/v1/creatives/<id> {call_to_action, link_url, asset_spec}
  · trước khi PATCH: chữ cũ đang nằm ở etp.bai_cr (bai-qc.py đọc lúc lên) được GIỮ NGUYÊN — đó là chữ ad trên Meta đang mang; ghi etp.bai_cr.form_luc = lúc đưa về form
    → etp2 tab Thiết lập: camp tạo TRƯỚC form_luc vẫn chạy chữ cũ (Meta giữ bản creative riêng, external_creative_id), camp tạo SAU = chữ form
  · KHÔNG gắn lại creative vào ad đang có (cái gác CamThayCreative — anh 03/11/2026) — ad cũ đổi chữ chỉ khi anh lệnh riêng
  · --ad (anh 24/11/2026 "chủ động fix luôn các camp bị lỗi này ngay để còn áp dụng luôn"): gắn lại ĐÚNG creative đó (đã về form) vào ad của camp
    → Ethopex đẩy bản creative mới lên Meta. Mỗi camp phải có vé TRỰC TIẾP việc doi_cr (cong.py --ve-truc-tiep doi_cr --camp <id> --lenh "<câu anh>");
    cửa CamThayCreative đốt vé lúc gửi. Meta duyệt lại ad + camp đang chạy mất pha học. Xong ghi etp.bai_camp.chu_form_luc.
Dùng (box3): python3 ap-form-chu.py            — chỉ đếm, in mẫu
             python3 ap-form-chu.py --chay     — PATCH thật
             python3 ap-form-chu.py --ad <camp>:<vé>[:<creative>] [<camp>:<vé> …]
             python3 ap-form-chu.py --ban-nha <creative> …   — creative của đội / bài đăng có sẵn: tạo bản nhà cùng video, chữ form (in {cũ: mới})
             python3 ap-form-chu.py --kieu kien <creative> …  — creative NHÀ chưa gắn ad: đổi chữ sang kiểu Kiên (bộ chữ cùng phim trong apps/etp/chu-kieu.json)"""
import concurrent.futures as cf, json, os, sys, urllib.request
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D); import ethopex_api as EA
F, ds_l, dung_form = EA.FORM, EA.ds_l, EA.dung_form   # một chuẩn form: ethopex_api.py (cửa CamLechForm cũng dùng)
CHAY = "--chay" in sys.argv

def than_form(f):
    """form D (ethopex_api.form_cho) → thân PATCH / tạo creative"""
    return {"call_to_action": f["call_to_action"], "link_url": f["link_url"], "asset_spec": {k: f[k] for k in EA._CHU3}}
BODY = than_form(F)   # bộ tiếng Anh — phim ngôn ngữ khác: body_phim (góp ý #1987)
DOL = {json.dumps(than_form(EA.form_cho(k) or F), sort_keys=True) for k in ["en", *EA.FORM_NN]}   # thân "về form Dol" mọi ngôn ngữ → ghi form_luc

def body_phim(content_id):
    """thân form D theo ngôn ngữ phim (#1987 "Phim Es mà lại dùng tiếng Anh"); ngôn ngữ chưa có bộ chữ D → None (không lùi về tiếng Anh)"""
    f = EA.form_phim(content_id)
    return than_form(f) if f else None

def patch(cid, body=BODY):
    r = urllib.request.Request(f"https://api.ethopex.dev/api/v1/creatives/{cid}", data=json.dumps(body).encode(), method="PATCH",
                               headers={"authorization": "Bearer " + EA.T, "content-type": "application/json", "user-agent": "etp-form-chu"})
    try:
        d = json.load(urllib.request.urlopen(r, timeout=60)); d = d.get("data", d)
        if not dung_form(d): return cid, "lệch sau PATCH"
        if json.dumps(body, sort_keys=True) in DOL: EA._q(f"update etp.bai_cr set form_luc = now() where creative_id = {cid} and form_luc is null")
        else:   # kiểu khác Dol (chu-kieu.json): form_luc nghĩa là "về form Dol" (etp2 Thiết lập in chữ form khi thấy nó) → ghi CHỮ THẬT vừa PATCH vào bai_cr
            a = d.get("asset_spec") or {}; a = json.loads(a) if isinstance(a, str) else a
            j = lambda v: "'" + json.dumps(EA.ds_l(v), ensure_ascii=False).replace("'", "''") + "'::jsonb"
            EA._q(f"update etp.bai_cr set chinh = {j(a.get('primaryTexts'))}, tieu_de = {j(a.get('headlines'))}, mo_ta = {j(a.get('descriptions'))}, link = '{(d.get('link_url') or '').replace("'", "''")}', form_luc = null where creative_id = {cid}")
        return cid, "ok"
    except Exception as e: return cid, str(e)[:160]

def ban_nha(cr, duoi=" - form nha", body=None):   # duoi: đuôi tên bản mới (luot2.py: " - luot 2") · body: chữ + link khác form (len-phieu.py creative cũ: chữ của phiếu)
    """creative của người khác (đội) / ad chạy bài đăng có sẵn: tạo BẢN NHÀ cùng phim + cùng video, chữ = form — creative gốc không đụng.
    Trả id creative mới (bulk-jobs, đợi xong)."""
    c = EA.api(f"/api/v1/creatives/{int(cr)}"); c = c.get("data", c)
    v = c.get("video_url"); v = json.loads(v) if isinstance(v, str) and v.strip().startswith("[") else (v or [])
    if c.get("creative_type") != F["creative_type"] or not v: raise RuntimeError(f"creative {cr} không phải {F['creative_type']} có video — không sao")
    body = body or body_phim(c["content_id"])   # form D đúng ngôn ngữ phim (#1987)
    if not body: raise RuntimeError(f"phim {c['content_id']} ngôn ngữ {EA.lang_phim(c['content_id'])!r} chưa có bộ chữ D (apps/etp/form-chu-ngon-ngu.json) — không tạo bản")
    it = {"name": f"{c.get('name') or cr}{duoi}", "content_id": int(c["content_id"]), "creative_type": F["creative_type"], "traffic_source": "facebook",
          "status": "active", "image_url": [], "video_url": v, **{k: body[k] for k in ("call_to_action", "link_url", "asset_spec")}}
    j = EA.api("/api/v1/creatives/bulk-jobs", [it])   # thân là MẢNG trần (len-creative.py), bọc {"items": …} thì 400 unmarshal
    import time
    for _ in range(40):
        k = EA.api(f"/api/v1/creatives/bulk-jobs/{j['job_id']}")
        if k.get("status") not in ("pending", "processing", "running", "queued"): break
        time.sleep(10)
    moi = ((k.get("data") or [{}])[0].get("creative") or {}).get("id")
    if not moi: raise RuntimeError(f"bulk-jobs {j.get('job_id')} không trả creative: {str(k)[:200]}")
    return int(moi)

def gan_lai(camp, ve, cr_ep=None):
    """gắn lại creative (đã về form) vào ad của camp — vé trực tiếp doi_cr qua ETP_VE.
    cr_ep: creative chỉ định (bản nhà từ ban_nha / creative nhà đúng form) khi kho không có creative_id hoặc creative của ad không phải của nhà"""
    r = EA._q(f"select ad_id, coalesce(nullif(creative_id, 0), -1) from etp.camp where camp_id = {int(camp)} and ad_id is not null")
    if "|" not in r: return camp, "kho không có ad_id"
    ad, cr = (int(x) for x in r.split("|"))
    if cr_ep: cr = int(cr_ep)
    if cr <= 0: return camp, "kho không có creative_id — truyền creative: <camp>:<vé>:<creative>"
    c = EA.api(f"/api/v1/creatives/{cr}"); c = c.get("data", c)
    if not dung_form(c): return camp, f"creative {cr} chưa về form — không gắn"
    os.environ["ETP_VE"] = ve
    try: EA.api("/api/v1/campaigns/update", {"ads": [{"ad_id": ad, "creative_id": cr}]})
    except Exception as e: return camp, f"{type(e).__name__}: {str(e)[:160]}"
    finally: os.environ.pop("ETP_VE", None)
    EA._q(f"update etp.bai_camp set chu_form_luc = now() where camp_id = {int(camp)}")
    return camp, "ok"

# KIỂU TỰ DUYỆT (anh 26/11/2026 "Sx mỗi phim 2 camp dạng này và ko cần duyệt thủ công"): creative đổi sang chữ kiểu này xong là được duyệt luôn
TU_DUYET = {"kien": "anh 26/11/2026: camp kiểu Kiên không cần duyệt thủ công"}
def kieu(cr, ten):
    """creative NHÀ chưa gắn ad → chữ kiểu `ten` (ethopex_api.KIEU_DOI): bộ chữ CÙNG phim trong apps/etp/chu-kieu.json; CTA theo form, link = ethopex_api.link_kieu(ten)"""
    toi = (EA.jwt_tai(EA.T) or {}).get("user_id")
    c = EA.api(f"/api/v1/creatives/{int(cr)}"); c = c.get("data", c)
    if not toi or c.get("user_id") != toi: return cr, "không phải creative nhà — không đụng"
    if EA._q(f"select count(*) from etp.camp where creative_id = {int(cr)}") not in ("", "0"): return cr, "đã gắn camp — không đổi chữ creative đang chạy"
    ds = EA.chu_doi(ten, c["content_id"])
    if not ds: return cr, f"sổ chu-kieu.json chưa có chữ kiểu {ten} cho phim {c['content_id']}"
    pt, hl, de = ds[0]
    kq = patch(int(cr), {"call_to_action": F["call_to_action"], "link_url": EA.link_kieu(ten), "asset_spec": {"primaryTexts": pt, "headlines": hl, "descriptions": de}})
    if kq[1] == "ok" and ten in TU_DUYET:   # kiểu tự duyệt: chữ đúng kiểu đã lên → ghi duyệt để máy lên camp (lenh_cho SQL_CR_DUYET) — không đè lần anh đã loại / đã duyệt
        EA._q(f"insert into etp.cham_duyet (creative_id, ok, ai, ghi) values ({int(cr)}, true, 'máy · kiểu {ten}', '{TU_DUYET[ten]}') on conflict (creative_id) do nothing")
    return kq

if __name__ == "__main__" and "--kieu" in sys.argv:
    i = sys.argv.index("--kieu"); ten = sys.argv[i + 1]
    if ten not in EA.KIEU_DOI: raise SystemExit(f"kiểu {ten!r} chưa có trong ethopex_api.KIEU_DOI {sorted(EA.KIEU_DOI)}")
    print(json.dumps(dict(kieu(x, ten) for x in sys.argv[i + 2:] if x.isdigit()), ensure_ascii=False)); sys.exit(0)

if __name__ == "__main__" and "--ban-nha" in sys.argv:
    print(json.dumps({x: ban_nha(x) for x in sys.argv[sys.argv.index("--ban-nha") + 1:] if x.isdigit()})); sys.exit(0)

if __name__ == "__main__" and "--ad" in sys.argv:
    kq = [gan_lai(*x.split(":", 2)) for x in sys.argv[sys.argv.index("--ad") + 1:] if ":" in x]   # tuần tự: mỗi lệnh một vé trong ETP_VE
    print(json.dumps({"gan_lai": len(kq), "ok": sum(k[1] == "ok" for k in kq), "hong": [k for k in kq if k[1] != "ok"]}, ensure_ascii=False)); sys.exit(0)

if __name__ == "__main__":
    toi = (EA.jwt_tai(EA.T) or {}).get("user_id")
    if not toi: raise SystemExit("không đọc được user_id của token — dừng")
    EA._q("alter table etp.bai_cr add column if not exists form_luc timestamptz")
    tat = EA.doc_het("/api/v1/creatives?page_size=1000").get("data") or []
    nha = [c for c in tat if c.get("user_id") == toi]
    lech = [c for c in nha if not dung_form(c)]
    chi = [x for x in sys.argv[1:] if x.isdigit()]   # creative chỉ định (vd phim ES mang chữ tiếng Anh, #1987) — rỗng = mọi creative nhà lệch
    if chi: lech = [c for c in lech if str(c["id"]) in chi]
    thieu = [c["id"] for c in lech if not body_phim(c.get("content_id"))]   # ngôn ngữ chưa có bộ chữ D → không PATCH
    lech = [c for c in lech if c["id"] not in thieu]
    print(json.dumps({"tat_ca": len(tat), "nha": len(nha), "lech_form": len(lech), "thieu_bo_ngon_ngu": thieu[:20],
                      "theo_ngon_ngu": dict(__import__("collections").Counter(EA.lang_phim(c.get("content_id")) or "?" for c in lech)), "chay": CHAY}, ensure_ascii=False))
    for c in lech[:3]: print(" mẫu", c["id"], EA.lang_phim(c.get("content_id")), c.get("call_to_action"), c.get("link_url"), str(c.get("asset_spec"))[:120])
    if CHAY and lech:
        with cf.ThreadPoolExecutor(6) as ex: kq = list(ex.map(lambda c: patch(c["id"], body_phim(c.get("content_id"))), lech))
        hong = [k for k in kq if k[1] != "ok"]
        print(json.dumps({"da_sua": len(kq) - len(hong), "hong": len(hong), "mau_hong": hong[:5]}, ensure_ascii=False))
