#!/bin/bash
# LÀM MỚI 3D trên ngăn Cây thiết kế XR-30 (worlds.on.tc) sau mỗi nhịp donk có chi tiết mới đạt:
#   1. xuất GLB riêng các chi tiết đạt (7-ai/lap/xuat-glb-ct.py)
#   2. sinh lại cây (xuat-worlds.py, tự gắn 'glb'); cổng đặc điểm của xuat-worlds chặn thì chỉ vá 'glb' vào cây đang có (glb_cay.py)
#   3. commit đúng tệp cây + 3d/xr30 trong repo worlds, gộp origin, push main, scripts/day.sh lên box3
# Dùng: bash lam-moi-3d-worlds.sh [repo worlds]   (mặc định /Users/htuan/Me/GitHub/worlds)
set -euo pipefail
D="$(cd "$(dirname "$0")" && pwd)"; W="${1:-/Users/htuan/Me/GitHub/worlds}"; TV="$W/public/thu-vien"
~/.venvs/build123d/bin/python "$D/7-ai/lap/xuat-glb-ct.py"
TEP=(public/thu-vien/cay/xe-scorpion-xr30.json public/thu-vien/3d/xr30)
if WORLDS_THU_VIEN="$TV" python3 "$D/xuat-worlds.py"; then TEP+=(public/thu-vien/anh/xr30)
else echo "! xuat-worlds.py dừng (cổng ở trên) — chỉ vá GLB vào cây đang có"; python3 "$D/glb_cay.py" "$TV"; fi
cd "$W"
git add -- "${TEP[@]}"
git diff --cached --quiet && { echo "không có gì mới"; exit 0; }
git commit -q -m "Cây thiết kế XR-30: làm mới GLB 3D chi tiết đạt + cụm đã lắp (lam-moi-3d-worlds.sh)" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git fetch -q origin main; git merge -q --no-edit origin/main
git push -q origin HEAD:main
bash scripts/day.sh
