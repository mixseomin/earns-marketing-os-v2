#!/bin/bash
# Gác lệnh Bash cho hai agent XR-30: quyền dontAsk từ chối lệnh ghép mà không nói vì sao, agent dừng cả lượt
# (đo 06/12/2026 lần 6: "python3 a.py && python3 b.py" bị từ chối → agent kết lượt "cần mở quyền").
# Hook nói rõ cách tách để agent chạy lại ngay. Chỉ soi toán tử NGOÀI dấu nháy (mã python -c có | vẫn qua).
python3 -I -c '
import sys, json, shlex
c = json.load(sys.stdin).get("tool_input", {}).get("command", "")
try:
    lx = shlex.shlex(c, posix=True, punctuation_chars=True); lx.whitespace_split = True; tk = list(lx)
except ValueError:
    sys.exit(0)
xau = [t for t in tk if t in ("&&", "||", ";", "|", ">", ">>", "&", "2>&1") or t.startswith((">", "&"))]
if len(tk) > 1 and tk[0] == "git" and tk[1] == "-C": xau.append("git -C")
if tk and "python" in tk[0] and tk[0] != "python3":
    sys.stderr.write("Gọi Python bằng đúng chữ python3 (PATH đã trỏ venv có numpy, scipy, cv2, PIL) — đường khác như " + tk[0] + " không có quyền. Chạy lại ngay với python3, đừng dừng lượt.\n"); sys.exit(2)
if xau:
    sys.stderr.write("Lệnh bị chặn vì có " + ", ".join(sorted(set(xau))) + ". Mỗi lệnh Bash chỉ MỘT lệnh đơn. TÁCH thành các lệnh đơn rồi gọi Bash lần lượt từng lệnh NGAY BÂY GIỜ — đừng dừng lượt, đừng xin mở quyền. Git: chạy thẳng trong thư mục repo (git add -A rồi git commit -m …), không git -C. Cần lưu đầu ra thì cho script tự ghi tệp (--ra <tệp>).\n")
    sys.exit(2)
'
