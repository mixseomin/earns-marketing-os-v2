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
KHO=/etc/credstore.encrypted; RAM=/run/khoa
TAM=$(mktemp -d /run/khoa/.doi-mk.XXXXXX); chmod 700 "$TAM"; trap 'rm -rf "$TAM"' EXIT

giai() { # giai <cred> → stdout; thử tên = tên tệp, rồi 'env' (ma-hoa-khoa dùng LoadCredentialEncrypted=env:…)
  local c="$1" n; n=$(basename "$c" .cred)
  systemd-creds decrypt --name="$n" "$c" - 2>/dev/null && { echo "$n" > "$TAM/ten"; return 0; }
  systemd-creds decrypt --name=env "$c" - 2>/dev/null && { echo env > "$TAM/ten"; return 0; }
  return 1
}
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
RAMF=(); for f in "$RAM"/*; do [ -f "$f" ] && grep -qF -- "$CU" "$f" && RAMF+=("$f"); done
CRED=(); for c in "$KHO"/*.cred; do giai "$c" > "$TAM/x" 2>/dev/null && grep -qF -- "$CU" "$TAM/x" && CRED+=("$c:$(cat "$TAM/ten")"); done; rm -f "$TAM/x"
DV=(); for p in $(ls /proc | grep -E '^[0-9]+$'); do
  { tr '\0' '\n' < /proc/$p/environ; } 2>/dev/null | grep -qF -- "$CU" || continue
  u=$(grep -oE '[^/]+\.service' /proc/$p/cgroup 2>/dev/null | tail -1); [ -n "$u" ] && DV+=("$u")
done; DV=($(printf '%s\n' "${DV[@]}" | sort -u))
echo "user $U (DB $DB): ${#RAMF[@]} tệp khoá RAM · ${#CRED[@]} bản .cred · dịch vụ mang mk cũ: ${DV[*]:-(không)}"
for f in "${RAMF[@]}"; do echo "  RAM  $f"; done; for c in "${CRED[@]}"; do echo "  cred ${c%%:*}"; done
[ "$LAM" = --lam ] || { echo "(chỉ xem — thêm --lam để đổi)"; exit 0; }

# 3. thay trong kho khoá
MOI=$(openssl rand -hex 24)
thay() { python3 -c 'import sys;p,a,b=sys.argv[1:4];s=open(p).read();open(p,"w").write(s.replace(a,b))' "$1" "$CU" "$MOI"; }
for f in "${RAMF[@]}"; do thay "$f"; done
"$TU/khoa-ram.sh" giu >/dev/null
for x in "${CRED[@]}"; do c="${x%%:*}"; n="${x##*:}"
  systemd-creds decrypt --name="$n" "$c" "$TAM/c" 2>/dev/null; thay "$TAM/c"
  systemd-creds encrypt --name="$n" "$TAM/c" "$c.moi" 2>/dev/null
  systemd-creds decrypt --name="$n" "$c.moi" - 2>/dev/null | cmp -s - "$TAM/c" || { rm -f "$c.moi"; echo "HỎNG: mã hoá lại $c không khớp — DỪNG trước khi đổi mật khẩu DB (tệp RAM đã sửa, chạy lại script sẽ thấy 2 mật khẩu)"; exit 1; }
  mv "$c.moi" "$c"; rm -f "$TAM/c"
done
# 4. đổi trong Postgres (qua stdin)
printf "alter role %s password '%s';\n" "$U" "$MOI" | sudo -u postgres psql -X -q -v ON_ERROR_STOP=1 >/dev/null
echo "đã đổi mật khẩu $U trong Postgres + ${#RAMF[@]} tệp RAM + ${#CRED[@]} .cred"
# 5. khởi động lại dịch vụ đang mang mật khẩu cũ
# Dịch vụ oneshot (việc theo lịch, vd etp-dong-bo) KHÔNG khởi động lại: restart = chạy lại cả việc và ĐỨNG CHỜ nó xong (tới 15 phút, 04/12/2026);
# lần chạy kế theo lịch tự đọc mật khẩu mới từ kho khoá.
for u in "${DV[@]}"; do
  if [ "$(systemctl show -p Type --value "$u")" = oneshot ]; then echo "  bỏ qua $u (oneshot — lần chạy kế tự nhận mật khẩu mới)"; continue; fi
  systemctl restart "$u" && echo "  khởi động lại $u: $(sleep 3; systemctl is-active "$u")"
done
# 6. kiểm
PGPASSWORD="$MOI" psql -X -h 127.0.0.1 -U "$U" -d "$DB" -tAc "select 1" >/dev/null 2>&1 && echo "mật khẩu mới: vào được" || { echo "HỎNG: mật khẩu mới không vào được"; exit 1; }
R=$(PGPASSWORD="$CU" psql -X -h 127.0.0.1 -U "$U" -d "$DB" -tAc "select 1" 2>&1 || true)
case "$R" in *"password authentication failed"*) echo "mật khẩu cũ: bị từ chối";; *) echo "HỎNG: mật khẩu cũ không bị từ chối đúng kiểu ($R)"; exit 1;; esac
CON=0; for p in $(ls /proc | grep -E '^[0-9]+$'); do { tr '\0' '\n' < /proc/$p/environ; } 2>/dev/null | grep -qF -- "$CU" && CON=$((CON+1)); done
echo "tiến trình còn mang mật khẩu cũ: $CON"
