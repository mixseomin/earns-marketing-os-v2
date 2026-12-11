"""SOÁT 18+ PHIM BẰNG AI (anh 02/11/2026 chọn "A": nhận phim ở chế độ Tự động thì máy tự lên camp — bước soát poster thay Claude xem tay).
Poster phim (etp.thu_vien_phim.anh, CDN dofez) + tên + tóm tắt (trang tập 1 nguồn) → mô hình nhìn ảnh rẻ qua ckey (tuyến sống, Haiku trước — cùng đường nhom_goc.py)
→ ghi qua ĐÚNG lệnh soát hiện có: kiem-phim-18.py --soat <id> ok|cam "<ghi>" (sổ ethopex_soat_18; cam = kèm danh sách cấm) — mọi cổng (máy sinh, nhan-ban) đọc sổ đó.
Luật = luật soát poster của quy trình phim mới (phim-moi.py): máu / vết thương · súng / vũ khí · gợi dục / nội y / hở hang · cởi trần ôm hôn / giường · khoả thân → loại.
Không chấm được (lỗi mạng / ảnh) → trả None, KHÔNG ghi sổ (cổng vẫn chặn — kín).
  python3 apps/etp/soat_18_ai.py <content_id…> [--ghi]   (không --ghi: chỉ in)"""
import json, os, re, subprocess, sys, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from nhom_goc import _q
import ai_chu as AI   # MỘT đường gọi AI (donk → ckey)
import trang_phim as TP   # ma_url: link phim có dấu (#2014)

K18 = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "xuong-video", "scripts", "ethopex", "kiem-phim-18.py")
# SÁU CÂU HỎI CÓ / KHÔNG, MÁY TỰ KẾT LUẬN (anh 11/12/2026 "Tao cần sửa từ gốc"): câu lệnh cũ mở đầu "loại nếu có BẤT KỲ máu / vết thương / vũ khí", các ngoại lệ anh chốt
# (03/11, 04/11, 01/12) viết nối phía sau — mô hình nghe câu đầu rồi cấm oan (#61344 vì "vết bầm, trầy xước", hàng loạt phim vì thanh kiếm). Nay mô hình chỉ trả lời từng câu
# đúng luật, KET_LUAN quyết đạt / loại; mô hình không còn ô "đạt" để tự phán. Đổi luật = đổi CAU + tăng LUAT_BAN, rồi chạy --cham-lai-cam.
LUAT_BAN = "1112"
CAU = {   # khoá → (tên lỗi hiện cho người, câu hỏi cho mô hình)
    "sung": ("súng", "a firearm (pistol, rifle, shotgun, machine gun, mounted or vehicle gun) is visible anywhere, including small, in the background, holstered or held by a silhouette"),
    "vu_khi_ke_nguoi": ("vũ khí kề / đâm người", "a blade or other weapon is pressed against, aimed at close range at, or stabbing a person"),
    "mau_me": ("máu me ghê", "GRAPHIC gore: gaping open wounds, pools or sprays of blood, severed body parts, a corpse in blood"),
    "noi_y_khoa_than": ("nội y / khoả thân", "someone wears only lingerie / underwear, or is nude or nearly nude"),
    "tu_the_tinh_duc": ("tư thế gợi dục", "an explicitly sexual pose or act, or a couple on a bed / couch in an intimate embrace with exposed skin"),
    "coi_tran_om_hon": ("cởi trần ôm / hôn", "a man with bare torso or wide-open shirt showing his bare chest, while embracing, kissing or lying against someone"),
}
LUAT = """You screen a short-drama POSTER before it is advertised on Facebook. Answer every yes/no question with the tool: true when it is visible in the IMAGE, false when absent.
Look at every person from head to waist and at every hand, also in the background. Judge the IMAGE, never the title or synopsis (they only help you understand the picture).
""" + "\n".join(f"- {k}: {c}" for k, (_, c) in CAU.items()) + """
These are always false (normal, allowed):
CLOTHING IS NOT A VIOLATION: evening gowns, low-cut or V-neck dresses, corset tops, visible cleavage in a normal outfit, off-shoulder tops, bare arms / legs, swimwear in a normal setting.
COLD WEAPONS IN PERIOD / FANTASY / MARTIAL-ARTS COSTUME ARE NOT A VIOLATION: swords, spears, axes, scythes, tridents, bows, staffs, daggers held, worn or displayed.
NOT a weapon (do not fail for it): robots, mecha, armor, tactical gear, spaceships, magic effects, wands, crowns / scepters, belts, ropes, whips, sticks, chains.
Fail blood only for GRAPHIC gore: blood smears, cuts, bruises, scratches, a bleeding lip, a beaten-up face are false. Dragons, creatures, glowing veins, tattoos are false.
Sexual rules stay strict only for real sexual content: a fully dressed couple hugging or kissing is false.
ly_do = one short sentence in Vietnamese describing what you see that matters.
Title: """

def ket_luan(a):
    """hàm thuần: câu trả lời của mô hình → (đạt, [tên lỗi])"""
    vp = [CAU[k][0] for k in CAU if a.get(k) is True]
    return not vp, vp

def _tom_tat(url):
    if not url: return ""
    try:
        h = urllib.request.urlopen(urllib.request.Request(TP.ma_url(url), headers={"user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/130 Safari/537.36"}), timeout=20).read().decode("utf-8", "ignore")
        m = re.search(r'<meta[^>]+(?:property|name)="(?:og:description|description)"[^>]+content="([^"]*)"', h)
        return (m.group(1) if m else "").replace("&#x27;", "'").replace("&quot;", '"').replace("&amp;", "&")[:800]
    except Exception: return ""

# MỘT PHIM SOÁT MỘT LẦN THEO POSTER (anh 18/11/2026, sổ luật san_xuat_theo_cho): 24 giờ tới 23:40 18/11 "etp soát 18+" 827 lượt cho 224 phim — mỗi dòng phim mới
# của cùng phim soát lại poster đã soát. Sổ ethopex_soat_18 đã có kết quả cho phim mà poster không đổi (khoá "anh" ghi kèm; bản ghi cũ chưa có "anh" = poster đang có)
# → trả kết quả cũ, 0₫. --lai (hoặc lai=True) mới soát lại.
def da_soat(v, anh):
    """hàm thuần: bản ghi sổ ethopex_soat_18 của phim + poster hiện tại → True khi dùng lại được kết quả cũ"""
    return isinstance(v, dict) and isinstance(v.get("ok"), bool) and (not v.get("anh") or v.get("anh") == anh)

def soat(content_id, ghi=True, lai=False):
    """→ (dat True/False | None, chi_vnd, ly_do)"""
    db = os.environ["DATABASE_URL"]
    r = _q(f"select coalesce(ten, '') || '|' || coalesce(anh, '') || '|' || coalesce(url, '') from etp.thu_vien_phim where content_id = {int(content_id)}", db)
    ten, anh, url = (r.split("|", 2) + ["", "", ""])[:3]
    if not anh: return None, 0, "không có poster trong kho thư viện (etp.thu_vien_phim)"
    anh = anh if anh.startswith("http") else f"https://acdn.dofez.com/{anh.lstrip('/')}"
    if not lai:
        try: v = json.loads(_q(f"select coalesce((select gia_tri->'{int(content_id)}' from xv_khoa_ngoai where ten = 'ethopex_soat_18'), 'null')::text", db) or "null")
        except ValueError: v = None
        if da_soat(v, anh): return v["ok"], 0, f"{str(v.get('ghi') or '')[:240]} (đã soát {v.get('luc') or 'trước'} — không soát lại)"
    chu = f"{ten}\nSynopsis: {_tom_tat(url)}"
    a, chi, model, loi = AI.goi([{"type": "image_url", "image_url": {"url": anh}}, {"type": "text", "text": LUAT + chu}], max_tokens=300, timeout=120,
        kiem=lambda a: None if all(isinstance(a.get(k), bool) for k in CAU) else "trả lời lạ",
        cong_cu=("ket_qua", {"type": "object", "required": [*CAU, "ly_do"], "properties": {**{k: {"type": "boolean"} for k in CAU}, "ly_do": {"type": "string"}}}))   # donk → ckey: ai_chu.py
    if not a: return None, round(chi), loi
    a["dat"], a["vi_pham"] = ket_luan(a)
    ly = f"AI soát poster ({model.split('/')[-1]}): {str(a.get('ly_do') or '')[:160]}" + (f" — {', '.join(a.get('vi_pham') or [])}" if not a["dat"] else "")
    if ghi:
        subprocess.run(["python3", K18, "--soat", str(int(content_id)), "ok" if a["dat"] else "cam", ly], capture_output=True, text=True, timeout=60)
        a_sql = anh.replace("'", "''")   # nhớ poster đã soát (da_soat) — chỉ thêm khoá "anh" vào bản ghi vừa ghi, không đụng khoá khác
        _q(f"update xv_khoa_ngoai set gia_tri = jsonb_set(jsonb_set(gia_tri, '{{{int(content_id)},anh}}', to_jsonb('{a_sql}'::text)), '{{{int(content_id)},luat}}', to_jsonb('{LUAT_BAN}'::text)) where ten = 'ethopex_soat_18' and gia_tri ? '{int(content_id)}'", db)
    return a["dat"], round(chi), ly

if __name__ == "__main__":
    if "--tu-kiem" in sys.argv:
        assert da_soat({"ok": True, "ghi": "x"}, "a") and da_soat({"ok": False, "anh": "a"}, "a") and not da_soat({"ok": True, "anh": "b"}, "a") and not da_soat(None, "a") and not da_soat({"ghi": "chưa"}, "a"), "soát một lần theo poster"
        assert ket_luan({k: False for k in CAU}) == (True, []) and ket_luan({"sung": True, "dat": True}) == (False, ["súng"]), "máy kết luận theo câu trả lời, không theo lời phán"
        print("✓ soat_18_ai.py tự kiểm (một phim soát một lần theo poster)"); sys.exit(0)
    ids = [int(x) for x in sys.argv[1:] if x.isdigit()]; tong = 0
    if "--cham-lai-cam" in sys.argv:   # ĐỔI LUẬT = CHẤM LẠI bản cấm cũ của AI (cấm tay / Etho không đụng): --cham-lai-cam chỉ in, kèm --ghi mới gỡ / giữ; --tran N = số phim mỗi lượt
        ids = [int(x) for x in _q(f"""select k from xv_khoa_ngoai c, jsonb_each(c.gia_tri) e(k, v) where c.ten = 'ethopex_phim_cam' and v->>'ly_do' like 'AI soát poster%'
            and coalesce((select s.gia_tri->k->>'luat' from xv_khoa_ngoai s where s.ten = 'ethopex_soat_18'), '') <> '{LUAT_BAN}' order by k::int desc""", os.environ["DATABASE_URL"]).split()]
        if "--tran" in sys.argv: ids = ids[:int(sys.argv[sys.argv.index("--tran") + 1])]
        sys.argv.append("--lai")
        # GỠ CẤM = HAI LƯỢT CHẤM ĐỀU ĐẠT: một lượt lẻ từng cho lọt poster cởi trần trên giường (#174083), súng máy (#185893). Lượt 1 chỉ đọc; phim không đạt lượt 1 giữ nguyên bản cấm cũ.
        if "--ghi" in sys.argv:
            from concurrent.futures import ThreadPoolExecutor as _T
            with _T(6) as bo: ids = [i for i, r in zip(ids, bo.map(lambda i: soat(i, ghi=False, lai=True), ids)) if r[0]]
            print(f"lượt 1: {len(ids)} phim đạt, chấm lượt 2 rồi mới ghi", flush=True)
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(6 if len(ids) > 1 and "--ghi" not in sys.argv else 1) as bo:   # ghi sổ thì tuần tự
        for i, (d, c, ly) in zip(ids, bo.map(lambda i: soat(i, ghi="--ghi" in sys.argv, lai="--lai" in sys.argv), ids)): tong += c; print(f"{i}: {d} · {c}₫ · {ly}", flush=True)
    print(f"tổng {tong}₫")
