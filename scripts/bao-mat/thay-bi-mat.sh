#!/usr/bin/env bash
# THAY MỘT CHUỖI BÍ MẬT ĐÃ LỘ TRÊN MỘT MÁY (card #2028 — khoá Cloudflare Global, token…; mật khẩu Postgres có doi-mk-pg.sh riêng vì cần ALTER ROLE).
#
# Đi theo CHÍNH CHUỖI, không theo tên biến / tên tệp: mọi tệp khoá RAM (/run/khoa), mọi .cred (/etc/credstore.encrypted, giải thử),
# và các tệp chữ thường liệt kê thêm (--tep) có chứa chuỗi cũ → thay bằng chuỗi mới; .cred mã hoá lại + giải thử khớp rồi mới thay;
# rồi khởi động lại dịch vụ (không oneshot) có tiến trình đang mang chuỗi cũ trong môi trường. Không bao giờ in chuỗi.
# Chuỗi cũ + mới đi qua STDIN (hai dòng) — không lên dòng lệnh / ps / lịch sử shell.
#
#   printf '%s\n%s\n' "$CU" "$MOI" | thay-bi-mat.sh [--tep <tệp>]… [--lam]
# Không --lam: chỉ in sẽ đụng bao nhiêu chỗ.
set -euo pipefail
LAM=0; TEP=()
while [ $# -gt 0 ]; do case "$1" in --lam) LAM=1; shift;; --tep) TEP+=("$2"); shift 2;; *) echo "tham số lạ: $1"; exit 2;; esac; done
read -r CU; read -r MOI
[ ${#CU} -ge 16 ] && [ ${#MOI} -ge 16 ] && [ "$CU" != "$MOI" ] || { echo "chuỗi cũ/mới phải ≥16 ký tự và khác nhau"; exit 1; }
KHO=/etc/credstore.encrypted; RAM=/run/khoa; TU=$(cd "$(dirname "$0")" && pwd)
TAM=$(mktemp -d "${RAM:-/tmp}/.thay.XXXXXX" 2>/dev/null || mktemp -d); chmod 700 "$TAM"; trap 'rm -rf "$TAM"' EXIT
giai() { local c="$1" n; n=$(basename "$c" .cred)
  systemd-creds decrypt --name="$n" "$c" - 2>/dev/null && { echo "$n" > "$TAM/ten"; return 0; }
  systemd-creds decrypt --name=env "$c" - 2>/dev/null && { echo env > "$TAM/ten"; return 0; }; return 1; }
RAMF=(); [ -d "$RAM" ] && for f in "$RAM"/*; do [ -f "$f" ] && grep -qF -- "$CU" "$f" && RAMF+=("$f"); done
CRED=(); [ -d "$KHO" ] && for c in "$KHO"/*.cred; do [ -f "$c" ] || continue; giai "$c" > "$TAM/x" 2>/dev/null && grep -qF -- "$CU" "$TAM/x" && CRED+=("$c:$(cat "$TAM/ten")"); done; rm -f "$TAM/x"
THUONG=(); for f in "${TEP[@]}"; do [ -f "$f" ] && [ ! -L "$f" ] && grep -qF -- "$CU" "$f" && THUONG+=("$f"); done
DV=(); if command -v systemctl >/dev/null; then for p in $(ls /proc | grep -E '^[0-9]+$'); do
  { tr '\0' '\n' < /proc/$p/environ; } 2>/dev/null | grep -qF -- "$CU" || continue
  u=$(grep -oE '[^/]+\.service' /proc/$p/cgroup 2>/dev/null | tail -1); [ -n "$u" ] && DV+=("$u"); done; fi
DV=($(printf '%s\n' "${DV[@]}" | sort -u))
echo "$(hostname): ${#RAMF[@]} tệp RAM · ${#CRED[@]} .cred · ${#THUONG[@]} tệp thường · dịch vụ: ${DV[*]:-(không)}"
[ "$LAM" = 1 ] || { echo "(chỉ xem — thêm --lam để thay)"; exit 0; }
thay() { python3 -c 'import sys;p,a,b=sys.argv[1:4];s=open(p).read();open(p,"w").write(s.replace(a,b))' "$1" "$CU" "$MOI"; }
for f in "${RAMF[@]}" "${THUONG[@]}"; do thay "$f"; done
[ ${#RAMF[@]} -eq 0 ] || "$TU/khoa-ram.sh" giu >/dev/null
for x in "${CRED[@]}"; do c="${x%%:*}"; n="${x##*:}"
  systemd-creds decrypt --name="$n" "$c" "$TAM/c" 2>/dev/null; grep -qF -- "$CU" "$TAM/c" || { rm -f "$TAM/c"; continue; }   # bản .cred của tệp RAM đã được giu lưu lại
  thay "$TAM/c"; systemd-creds encrypt --name="$n" "$TAM/c" "$c.moi" 2>/dev/null
  systemd-creds decrypt --name="$n" "$c.moi" - 2>/dev/null | cmp -s - "$TAM/c" || { rm -f "$c.moi"; echo "HỎNG: mã hoá lại $c không khớp"; exit 1; }
  mv "$c.moi" "$c"; rm -f "$TAM/c"
done
for u in "${DV[@]}"; do
  if [ "$(systemctl show -p Type --value "$u")" = oneshot ]; then echo "  bỏ qua $u (oneshot)"; continue; fi
  systemctl restart "$u" && echo "  khởi động lại $u: $(sleep 3; systemctl is-active "$u")"
done
CON=0; for f in "${RAMF[@]}" "${THUONG[@]}"; do grep -qF -- "$CU" "$f" && CON=$((CON+1)); done
echo "$(hostname): đã thay · tệp còn chuỗi cũ: $CON"
