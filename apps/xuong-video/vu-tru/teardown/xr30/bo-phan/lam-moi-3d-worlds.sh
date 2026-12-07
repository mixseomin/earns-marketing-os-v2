#!/bin/bash
# LÀM MỚI 3D trên ngăn Cây thiết kế XR-30 (worlds.on.tc) sau mỗi nhịp donk có chi tiết mới đạt:
#   1. xuất GLB riêng các chi tiết đạt (7-ai/lap/xuat-glb-ct.py)
#   2. sinh lại cây (xuat-worlds.py, tự gắn 'glb'); cổng đặc điểm của xuat-worlds chặn thì chỉ vá 'glb' vào cây đang có (glb_cay.py)
#   3. commit đúng tệp cây + 3d/xr30 trong repo worlds, gộp origin, push main, scripts/day.sh lên box3
# Dùng: bash lam-moi-3d-worlds.sh [repo worlds]   (mặc định cây làm việc sạch /Users/htuan/Me/GitHub/worlds-wt-xr30v2 — repo worlds chính có việc dở của phiên khác, gộp vấp)
set -euo pipefail
# NGỪNG 08/12/2026: anh chốt 3D XR-30 chỉ làm ở 3d.on.tc (python3 /Users/htuan/Me/GitHub/3d/scripts/xr30.py), không đẩy GLB lên thư viện worlds nữa cho nhẹ.
echo "lam-moi-3d-worlds.sh đã ngừng: 3D XR-30 chỉ ở 3d.on.tc → python3 /Users/htuan/Me/GitHub/3d/scripts/xr30.py" >&2; exit 2
D="$(cd "$(dirname "$0")" && pwd)"; W="${1:-/Users/htuan/Me/GitHub/worlds-wt-xr30v2}"; git -C "$W" fetch -q origin main; git -C "$W" merge -q --ff-only origin/main; TV="$W/public/thu-vien"
~/.venvs/build123d/bin/python "$D/7-ai/lap/xuat-glb-ct.py"
TEP=(public/thu-vien/cay/xe-scorpion-xr30.json public/thu-vien/3d/xr30)
# chỉ vá 'glb' vào cây ĐANG CÓ trên worlds — không sinh lại cây bằng xuat-worlds.py: bản đó đổi id nút (07/12/2026 làm rơi 3D từ 30 xuống 9 nút)
python3 "$D/glb_cay.py" "$TV"
cd "$W"
git add -- "${TEP[@]}"
git diff --cached --quiet && { echo "không có gì mới"; exit 0; }
git commit -q -m "Cây thiết kế XR-30: làm mới GLB 3D chi tiết đạt + cụm đã lắp (lam-moi-3d-worlds.sh)" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git fetch -q origin main; git merge -q --no-edit origin/main
git push -q origin HEAD:main
bash scripts/day.sh
