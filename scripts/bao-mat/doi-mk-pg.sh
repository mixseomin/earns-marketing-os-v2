#!/usr/bin/env bash
# ĐỔI MẬT KHẨU MỘT USER POSTGRES ĐÃ LỘ (sự cố box3 03/12/2026, card #2028 — đợt 1: mật khẩu DB).
#
# Mật khẩu cũ nằm rải ở nhiều nơi, tên biến khác nhau (DATABASE_URL, SPY_DATABASE_URL, PN_DATABASE_URL, STEAMSOLO_DATABASE_URL…),
# có chỗ là tệp khoá RAM (khoa-ram: /run/khoa/*), có chỗ là bản mã hoá riêng của dịch vụ (ma-hoa-khoa: /etc/credstore.encrypted/*.cred).
# Đổi tay từng chỗ thì sót. Script này đi theo CHÍNH CHUỖI MẬT KHẨU, không theo tên biến:
#   1. lấy mật khẩu cũ từ URL postgres://<user>:<mk>@ trong kho khoá (nhiều giá trị khác nhau → dừng, không đoán)
#   2. tìm mọi tệp RAM + mọi .cred (giải thử) có chứa chuỗi đó
#   3. --lam: thay bằng mật khẩu mới (ngẫu nhiên 48 hex) — .cred mã hoá lại + giải thử khớp rồi mới thay; tệp RAM lưu lại bằng khoa-ram giu
#   4. ALTER ROLE … PASSWORD (đưa qua stdin, không lộ trên dòng lệnh / ps)
#   5. khởi động lại ĐÚNG những dịch vụ có tiến trình đang mang mật khẩu cũ trong môi trường
#   6. kiểm: mật khẩu mới vào được, cũ bị từ chối, dịch vụ đã khởi động lại đều active
# Script chạy theo lịch (cron, timer) đọc tệp khoá mỗi lần chạy → tự nhận mật khẩu mới, không cần làm gì.
# Không bao giờ in mật khẩu.
#
#   doi-mk-pg.sh <user>          xem: bao nhiêu tệp / .cred / dịch vụ sẽ bị đụng
#   doi-mk-pg.sh <user> --lam    đổi thật
set -euo pipefail
U="${1:?thiếu user}"; LAM="${2:-}"; TU=$(cd "$(dirname "$0")" && pwd)
[[ "$U" =~ ^[a-z][a-z0-9_]*$ ]] || { echo "tên user chỉ a-z0-9_"; exit 1; }
. "$TU/bi-mat-chung.sh"   # giai · tim_noi · thay_het · khoi_dong_lai · con_cu (dùng chung với thay-bi-mat.sh)
TAM=$(mktemp -d "$RAM/.doi-mk.XXXXXX"); chmod 700 "$TAM"; trap 'rm -rf "$TAM"' EXIT
THEM=(/root/.*_dburl)   # địa chỉ DB cho cron gõ tay (psql "$(cat …)") — nằm ngoài kho khoá nên 04/12/2026 bị sót, cron hỏng im một tuần
# 1. mật khẩu cũ
{ for f in "$RAM"/*; do [ -f "$f" ] && cat "$f"; done; for c in "$KHO"/*.cred; do giai "$c" || true; done; } 2>/dev/null \
  | grep -oE "postgres(ql)?://$U:[^@[:space:]\"']+@[^/[:space:]\"']+/[A-Za-z0-9_]+" > "$TAM/url" || true
sed -E "s#^postgres(ql)?://$U:##; s#@.*##" "$TAM/url" | sort -u > "$TAM/cu"
DB=$(sed -E 's#.*/##' "$TAM/url" | sort | uniq -c | sort -rn | awk 'NR==1{print $2}')   # DB của user (dùng để kiểm đăng nhập — CONNECT đã thu khỏi PUBLIC nên không thử vào DB postgres)
case "$(wc -l < "$TAM/cu" | tr -d ' ')" in
  0) echo "không thấy URL nào của user $U trong kho khoá — dừng"; exit 1;;
  1) ;;
  *) echo "kho khoá có $(wc -l < "$TAM/cu" | tr -d ' ') mật khẩu KHÁC NHAU cho $U — dừng, không đoán (soát lại tệp khoá trước)"; exit 1;;
esac
CU=$(cat "$TAM/cu")
# 2. nơi giữ mật khẩu cũ
tim_noi
echo "user $U (DB $DB): ${#RAMF[@]} tệp khoá RAM · ${#CRED[@]} bản .cred · dịch vụ mang mk cũ: ${DV[*]:-(không)}"
for f in "${RAMF[@]}"; do echo "  RAM  $f"; done; for c in "${CRED[@]}"; do echo "  cred ${c%%:*}"; done
[ "$LAM" = --lam ] || { echo "(chỉ xem — thêm --lam để đổi)"; exit 0; }

# 3. thay trong kho khoá
MOI=$(openssl rand -hex 24)
thay_het   # hỏng giữa chừng → exit 1 TRƯỚC khi đổi mật khẩu DB (tệp RAM đã sửa thì chạy lại script sẽ thấy 2 mật khẩu)
# 4. đổi trong Postgres (qua stdin)
printf "alter role %s password '%s';\n" "$U" "$MOI" | sudo -u postgres psql -X -q -v ON_ERROR_STOP=1 >/dev/null
echo "đã đổi mật khẩu $U trong Postgres + ${#RAMF[@]} tệp RAM + ${#CRED[@]} .cred"
# 5. khởi động lại dịch vụ đang mang mật khẩu cũ
khoi_dong_lai
# 6. kiểm
PGPASSWORD="$MOI" psql -X -h 127.0.0.1 -U "$U" -d "$DB" -tAc "select 1" >/dev/null 2>&1 && echo "mật khẩu mới: vào được" || { echo "HỎNG: mật khẩu mới không vào được"; exit 1; }
R=$(PGPASSWORD="$CU" psql -X -h 127.0.0.1 -U "$U" -d "$DB" -tAc "select 1" 2>&1 || true)
case "$R" in *"password authentication failed"*) echo "mật khẩu cũ: bị từ chối";; *) echo "HỎNG: mật khẩu cũ không bị từ chối đúng kiểu ($R)"; exit 1;; esac
con_cu
