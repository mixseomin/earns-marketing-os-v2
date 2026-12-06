#!/bin/bash
# Gác Read ảnh lớn cho hai agent XR-30: cổng donk từ chối 413 khi phiên mang vài ảnh PNG gốc (đo 06/12/2026: 4 ảnh ~1 MB base64 → 413 → hỏng cả lượt chấm).
# Ảnh > 150 KB thì chặn, chỉ cách thu nhỏ.
f=$(python3 -c 'import sys,json;print(json.load(sys.stdin).get("tool_input",{}).get("file_path",""))')
case "$f" in *.png|*.jpg|*.jpeg|*.webp|*.PNG|*.JPG) ;; *) exit 0;; esac
[ -f "$f" ] || exit 0
kb=$(( $(stat -f%z "$f") / 1024 ))
if [ "$kb" -gt 150 ]; then
  echo "Ảnh $f nặng ${kb} KB — đọc ảnh gốc làm cổng AI từ chối (413) và hỏng cả lượt. Thu nhỏ trước: python3 -c 'from PIL import Image; im=Image.open(\"$f\").convert(\"RGB\"); im.thumbnail((700,700)); im.save(\"/tmp/xr30-nho-$(basename "$f" | sed 's/\.[a-zA-Z]*$//').jpg\", quality=70)' rồi Read tệp /tmp/xr30-nho-….jpg. Số đo thì để python đọc ảnh gốc." >&2
  exit 2
fi
exit 0
