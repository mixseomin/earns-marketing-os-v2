#!/usr/bin/env python3
"""CHỮ QC CHO KIỂU CREATIVE TĨNH MỚI (anh 08/11/2026: "xem còn kiểu nào hay và ấn tượng giống ảnh tĩnh"): chạy trên box3 (khoá donk / ckey), qua apps/etp/ai_chu.py (donk → ckey).
stdin: {"ten": tên phim, "lang": "en"|"es", "mo_ta": mô tả trang phim, "thoai": [câu phụ đề đọc từ tập miễn phí]}
stdout: {"tom_tat": [3 bản] chữ QC tóm tắt 3–4 câu có mốc xoay chuyển (kiểu Dramawave chạy 46 ngày), "cau_soc": [≤ 3] câu thoại nguyên văn gắt nhất,
         "ly_do": …, "vnd": chi phí}. Câu sốc phải lấy nguyên văn trong "thoai" — máy kiểm, không có thì trả rỗng."""
import json, os, re, sys, urllib.request
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "etp"))
import ai_chu as AI   # MỘT đường gọi AI (donk → ckey)

LUAT = """You write Facebook ad copy for the short drama "{t}" (language: {lang}).
Story description: {mo_ta}
Subtitle lines seen in the first free episodes (verbatim, may contain OCR noise):
{thoai}
1. tom_tat: THREE different primary texts, each 3–4 short sentences in {lang}, telling the setup from a different angle and ending on an unresolved twist
   (e.g. "Seven years later…", "He had no idea she was…") so the reader must watch to know what happens. No hashtags, no emojis, no sexual content, no violence words like kill/rape/blood.
2. cau_soc: THREE different lines copied EXACTLY from the subtitle lines above (verbatim, fix only OCR typos) — the most shocking / humiliating / dramatic lines that make a
   viewer stop scrolling. Prefer insults, betrayals, hidden-identity reveals. Must be safe for Facebook ads (no sexual words, no slurs).
3. chuoi_ss: 7–10 slides of dialogue taken EXACTLY from the subtitle lines above (verbatim words, fix only OCR typos), ordered so that read one after another they tell the story arc
   like a slideshow ad: the setup, the betrayal / insult, the victim's reaction, the escalation, ending on the strongest unresolved line.
   Each slide = ONE COMPLETE sentence a viewer understands alone: when a sentence is split across 2–3 consecutive subtitle lines, JOIN them into one slide;
   never output a fragment ("and needed her.", "she ever asked for.", "These nursing homes"). 5–14 words per slide.
   Every slide must carry emotion or conflict (insult, sacrifice, betrayal, money, threat, reveal; first person "I / you / my" preferred). Skip filler (greetings, names alone, "okay", "what?").
   In every slide wrap the ONE most charged word or short phrase (money amount, insult, betrayal word) in *asterisks*, e.g. "You're just an *old woman* now." — it is shown highlighted."""

def viet(j):
    a, chi, model, loi = AI.goi(LUAT.format(t=j["ten"], lang=j.get("lang", "en"), mo_ta=j.get("mo_ta") or "(none)", thoai="\n".join(f"- {x}" for x in (j.get("thoai") or [])[:150])),
        max_tokens=2000, timeout=180, cong_cu=("ghi", {"type": "object", "required": ["tom_tat", "cau_soc", "chuoi_ss", "ly_do"],
            "properties": {"tom_tat": {"type": "array", "items": {"type": "string"}}, "cau_soc": {"type": "array", "items": {"type": "string"}}, "chuoi_ss": {"type": "array", "items": {"type": "string"}}, "ly_do": {"type": "string"}}}))   # donk → ckey: apps/etp/ai_chu.py
    if not a: return {"tom_tat": [], "cau_soc": [], "chuoi_ss": [], "ly_do": loi, "vnd": round(chi)}
    ds = lambda v: [str(x).strip() for x in (v if isinstance(v, list) else [v]) if str(x or "").strip()]
    tu = lambda x: set(re.findall(r"[\w']+", x.lower().replace('’', "'")))   # bỏ dấu câu: 'condo.' = 'condo'
    # câu không nằm trong phụ đề = bịa → bỏ
    th = j.get("thoai") or []; cua = th + [" ".join(th[i:i + 2]) for i in range(len(th) - 1)] + [" ".join(th[i:i + 3]) for i in range(len(th) - 2)]   # câu thoại hay vắt qua 2–3 dòng phụ đề
    sach_ = lambda c: c.strip('"“”').replace("*", "")
    that = lambda v: [c.strip('"“”') for c in ds(v) if any(len(tu(sach_(c)) & tu(t)) >= 0.7 * len(tu(sach_(c))) for t in cua)]   # *nhấn* giữ lại cho chữ slide, bỏ khi so
    cs = [c.replace("*", "") for c in that(a.get("cau_soc"))]; ss = that(a.get("chuoi_ss"))   # chuỗi thoại slideshow (anh 30/11/2026: chữ slide phải là thoại có điểm nhấn, không phải mẩu tóm tắt)
    return {"tom_tat": ds(a.get("tom_tat"))[:3], "cau_soc": list(dict.fromkeys(cs))[:3], "chuoi_ss": list(dict.fromkeys(ss))[:11], "ly_do": str(a.get("ly_do"))[:300], "vnd": round(chi), "mo_hinh": model}

if __name__ == "__main__":
    print(json.dumps(viet(json.load(sys.stdin)), ensure_ascii=False))
