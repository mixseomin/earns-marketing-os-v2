#!/bin/bash
# GÁC GHI cho các agent XR-30 (hai-agent.mjs, nhieu-agent.mjs): Write / Edit chỉ được trong repo của chính agent ($GAC_REPO), trừ /tmp/xr30-*.
# $GAC_CAM (tuỳ chọn, ngăn bằng ':'): đường dẫn tương đối trong repo bị cấm ghi (vd khoi.py:thuoc/ cho agent sửa theo nhóm).
p=$(jq -r '.tool_input.file_path // .tool_input.notebook_path // empty')
[ -z "$p" ] && exit 0
case "$p" in /tmp/xr30-*) exit 0;; esac
case "$p" in "$GAC_REPO"/*) ;; *) echo "chỉ được ghi trong $GAC_REPO" >&2; exit 2;; esac
IFS=':' read -ra CAM <<< "${GAC_CAM:-}"
for c in "${CAM[@]}"; do
  [ -z "$c" ] && continue
  case "$p" in "$GAC_REPO/$c"*) echo "không được sửa $c — tệp này do bộ điều phối giữ (thước khoá / hình chung). Chỉ sửa tham-so.json (đúng nhóm tham số của mày) và so-tay.md." >&2; exit 2;; esac
done
exit 0
