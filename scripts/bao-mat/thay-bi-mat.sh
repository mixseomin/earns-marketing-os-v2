#!/usr/bin/env bash
# THAY MỘT CHUỖI BÍ MẬT ĐÃ LỘ TRÊN MỘT MÁY (card #2028 — khoá Cloudflare Global, token…; mật khẩu Postgres có doi-mk-pg.sh riêng vì cần ALTER ROLE).
#
# Đi theo CHÍNH CHUỖI, không theo tên biến / tên tệp: mọi tệp khoá RAM (/run/khoa), mọi .cred (/etc/credstore.encrypted, giải thử),
# và các tệp chữ thường liệt kê thêm (--tep) có chứa chuỗi cũ → thay bằng chuỗi mới; .cred mã hoá lại + giải thử khớp rồi mới thay;
# rồi khởi động lại dịch vụ (không oneshot) có tiến trình đang mang chuỗi cũ trong môi trường. Không bao giờ in chuỗi.
# Chuỗi cũ + mới đi qua STDIN (hai dòng) — không lên dòng lệnh / ps / lịch sử shell. Phần dùng chung: bi-mat-chung.sh.
#
#   printf '%s\n%s\n' "$CU" "$MOI" | thay-bi-mat.sh [--tep <tệp>]… [--lam]
# Không --lam: chỉ in sẽ đụng bao nhiêu chỗ.
set -euo pipefail
LAM=0; THEM=()
while [ $# -gt 0 ]; do case "$1" in --lam) LAM=1; shift;; --tep) THEM+=("$2"); shift 2;; *) echo "tham số lạ: $1"; exit 2;; esac; done
read -r CU; read -r MOI
[ ${#CU} -ge 16 ] && [ ${#MOI} -ge 16 ] && [ "$CU" != "$MOI" ] || { echo "chuỗi cũ/mới phải ≥16 ký tự và khác nhau"; exit 1; }
TU=$(cd "$(dirname "$0")" && pwd); . "$TU/bi-mat-chung.sh"
TAM=$(mktemp -d "$RAM/.thay.XXXXXX" 2>/dev/null || mktemp -d); chmod 700 "$TAM"; trap 'rm -rf "$TAM"' EXIT

tim_noi
echo "$(hostname): ${#RAMF[@]} tệp RAM · ${#CRED[@]} .cred · ${#THUONG[@]} tệp thường · dịch vụ: ${DV[*]:-(không)}"
[ "$LAM" = 1 ] || { echo "(chỉ xem — thêm --lam để thay)"; exit 0; }
thay_het
khoi_dong_lai
echo "$(hostname): đã thay · $(con_cu)"
