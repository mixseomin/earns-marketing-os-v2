#!/usr/bin/env bash
# MÃ HOÁ KHOÁ CỦA MỘT DỊCH VỤ (tầng A+B, sau sự cố box3 03/12/2026).
#
# Trước: khoá nằm dạng chữ thường trong EnvironmentFile (/etc/khoa/<unit>.env, /etc/*.env…) — ai copy
# được tệp (bản sao lưu, lỡ đẩy git, chép ổ đĩa) là đọc được.
# Sau: khoá nằm trong /etc/credstore.encrypted/<unit>.cred, mã hoá bằng systemd-creds (khoá máy
# /var/lib/systemd/credential.secret, chỉ root). Khi dịch vụ khởi động, systemd giải mã vào vùng nhớ
# riêng của ĐÚNG dịch vụ đó ($CREDENTIALS_DIRECTORY, user khác không thấy), bộ chạy chay-voi-khoa nạp
# vào môi trường rồi exec lệnh gốc. Tệp chữ thường được thay bằng bản mã hoá (không mất gì: giải
# được bằng `ma-hoa-khoa.sh mo <unit>`).
#
#   ma-hoa-khoa.sh lam <unit> <cổng>   gộp EnvironmentFile hiện tại → .cred, drop-in, khởi động lại, tự kiểm
#   ma-hoa-khoa.sh mo <unit>           in khoá đã giải mã (root) — để tra / sửa rồi `lam` lại
#   ma-hoa-khoa.sh go <unit>           trả về EnvironmentFile chữ thường như cũ
set -euo pipefail
KHO=/etc/credstore.encrypted; BO=/usr/local/sbin/chay-voi-khoa
mkdir -p "$KHO"; chmod 700 "$KHO"

cai_bo_chay() {
  cat > "$BO" <<'EOF'
#!/bin/sh
# Nạp khoá đã giải mã ($CREDENTIALS_DIRECTORY/env, systemd LoadCredentialEncrypted) vào môi trường rồi chạy lệnh gốc.
# Sinh bởi mos2 scripts/bao-mat/ma-hoa-khoa.sh.
[ -r "$CREDENTIALS_DIRECTORY/env" ] || { echo "chay-voi-khoa: thiếu khoá đã giải mã" >&2; exit 1; }
set -a; . "$CREDENTIALS_DIRECTORY/env"; set +a
exec "$@"
EOF
  chmod 755 "$BO"
}

U="${2:?thiếu unit}"; U="${U%.service}.service"; TEN="${U%.service}"
case "${1:-}" in
lam)
  CONG="${3:?thiếu cổng}"
  DI="/etc/systemd/system/$U.d"; mkdir -p "$DI"
  [ -f "$DI/ma-hoa.conf" ] && { echo "$U đã mã hoá rồi — muốn làm lại: go trước"; exit 1; }
  NGUON=$(systemctl show "$U" -p EnvironmentFiles --value | sed -E 's/ \(ignore_errors=[a-z]+\)//g')
  [ -n "$NGUON" ] || { echo "$U không có EnvironmentFile"; exit 1; }
  TAM=$(mktemp); chmod 600 "$TAM"
  for f in $NGUON; do grep -E '^[A-Za-z_][A-Za-z0-9_]*=' "$f" >> "$TAM"; done
  # Giá trị có ký tự lạ: bọc nháy đơn để `. env` (sh) đọc đúng như EnvironmentFile của systemd.
  python3 - "$TAM" <<'PY'
import sys,shlex
p=sys.argv[1]; out=[]
for l in open(p):
    k,v=l.rstrip('\n').split('=',1)
    if len(v)>=2 and v[0]==v[-1] and v[0] in '"\'': v=v[1:-1]
    out.append(f"{k}={shlex.quote(v)}")
open(p,'w').write('\n'.join(out)+'\n')
PY
  systemd-creds encrypt --name=env "$TAM" "$KHO/$TEN.cred"
  # Thử giải ngược trước khi dọn bản chữ thường — sai là dừng, không đổi gì.
  systemd-creds decrypt --name=env "$KHO/$TEN.cred" - | cmp -s - "$TAM" || { echo "giải thử KHÔNG khớp — dừng"; rm -f "$TAM" "$KHO/$TEN.cred"; exit 1; }
  rm -f "$TAM"
  cai_bo_chay
  GOC=$(systemctl show "$U" -p ExecStart --value | sed -nE 's/.*argv\[\]=([^;]*);.*/\1/p' | head -1)
  [ -n "$GOC" ] || { echo "không đọc được ExecStart"; exit 1; }
  printf '%s\n' "$NGUON" > "$KHO/$TEN.nguon"
  cat > "$DI/ma-hoa.conf" <<EOF
# Sinh bởi mos2 scripts/bao-mat/ma-hoa-khoa.sh — khoá mã hoá ở $KHO/$TEN.cred (sự cố 03/12/2026)
[Service]
EnvironmentFile=
LoadCredentialEncrypted=env:$KHO/$TEN.cred
ExecStart=
ExecStart=$BO $GOC
EOF
  systemctl daemon-reload; systemctl restart "$U"
  for i in $(seq 1 30); do MA=$(curl -s -o /dev/null -m 3 -w '%{http_code}' "http://127.0.0.1:$CONG/" 2>/dev/null || true); [[ "$MA" =~ ^[1-4][0-9][0-9]$ ]] && break; sleep 2; done
  if systemctl is-active -q "$U" && [[ "$MA" =~ ^[1-4][0-9][0-9]$ ]]; then
    # Dọn bản chữ thường: thay bằng bản mã hoá cạnh nó (.cred) — nội dung vẫn còn, chỉ không đọc trần được.
    for f in $NGUON; do case "$f" in /opt/earns-marketing-os-v2/.env.production|/root/.secrets/*) ;; *)
      echo "# khoá đã mã hoá: $KHO/$TEN.cred (ma-hoa-khoa.sh mo $TEN)" > "$f";; esac; done
    echo "OK $U: khoá mã hoá $KHO/$TEN.cred · HTTP $MA"
  else
    echo "HỎNG $U (HTTP ${MA:-không trả}) — gỡ, trả như cũ"; journalctl -u "$U" -n 12 --no-pager
    rm -f "$DI/ma-hoa.conf"; systemctl daemon-reload; systemctl restart "$U"; exit 1
  fi
  ;;
mo) systemd-creds decrypt --name=env "$KHO/$TEN.cred" - ;;
go)
  for f in $(cat "$KHO/$TEN.nguon"); do grep -q '^# khoá đã mã hoá' "$f" 2>/dev/null && systemd-creds decrypt --name=env "$KHO/$TEN.cred" "$f" && chmod 600 "$f"; done
  rm -f "/etc/systemd/system/$U.d/ma-hoa.conf"; systemctl daemon-reload; systemctl restart "$U"; echo "đã trả $U về EnvironmentFile chữ thường"
  ;;
*) sed -n 2,15p "$0"; exit 2;;
esac
