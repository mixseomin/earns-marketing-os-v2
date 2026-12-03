#!/usr/bin/env bash
# Cho một dịch vụ web trên box chạy bằng USER RIÊNG thay vì root.
#
# VÌ SAO: 03/12/2026 box3 bị chiếm qua lỗ RCE của Next ở examweight. Web chạy root nên kẻ lạ có
# root ngay: đọc được mọi khoá (/root/.secrets, /root/.ssh, .env của mọi app), cài rootkit.
# Web chạy user riêng thì một lỗ RCE chỉ lộ khoá của chính app đó.
#
# CÁCH: một drop-in systemd /etc/systemd/system/<unit>.d/user-rieng.conf — không sửa unit gốc,
# không sửa deploy của app. Mỗi lần khởi động, bước ExecStartPre chạy bằng root ("+") trả quyền
# thư mục app cho user (trừ node_modules / .git), nên deploy chạy root build xong cũng không gãy.
# Khoá vẫn nằm trong EnvironmentFile chỉ root đọc; systemd (root) nạp vào môi trường dịch vụ.
#
#   chay-user-rieng.sh <unit> <cổng> [--ghi <thư mục ngoài app cần ghi> ...]
#   chay-user-rieng.sh --go <unit>        # gỡ drop-in, trả về như cũ
#
# Tự kiểm sau khi đổi: dịch vụ active + HTTP trên cổng < 500; hỏng thì tự gỡ drop-in và báo.
set -euo pipefail

if [ "${1:-}" = "--go" ]; then
  U="${2%.service}.service"; rm -f "/etc/systemd/system/$U.d/user-rieng.conf"
  systemctl daemon-reload; systemctl restart "$U"; echo "đã gỡ, $U chạy lại như cũ"; exit 0
fi

UNIT="${1:?thiếu unit}"; UNIT="${UNIT%.service}.service"; CONG="${2:?thiếu cổng}"; shift 2   # có/không đuôi .service đều đúng thư mục drop-in
GHI=()
while [ $# -gt 0 ]; do case "$1" in --ghi) GHI+=("$2"); shift 2;; *) echo "tham số lạ: $1"; exit 2;; esac; done

DIR=$(systemctl show "$UNIT" -p WorkingDirectory --value)
[ -n "$DIR" ] && [ -d "$DIR" ] || { echo "$UNIT không có WorkingDirectory"; exit 1; }
case "$DIR" in /root*) echo "$DIR nằm trong /root — user thường không vào được, chuyển app ra /opt trước"; exit 1;; esac
USR="web-${UNIT%.service}"; USR="${USR:0:31}"

id "$USR" >/dev/null 2>&1 || useradd --system --no-create-home --shell /usr/sbin/nologin "$USR"

CHOWN="find $DIR -mindepth 1 -maxdepth 1 ! -name node_modules ! -name .git -exec chown -R $USR:$USR {} +"
for g in "${GHI[@]}"; do mkdir -p "$g"; CHOWN="$CHOWN; chown -R $USR:$USR $g"; done
# node_modules: chỉ cần đọc, nhưng next ghi cache vào node_modules/.cache khi chạy
CHOWN="$CHOWN; mkdir -p $DIR/node_modules/.cache && chown -R $USR:$USR $DIR/node_modules/.cache"

mkdir -p "/etc/systemd/system/$UNIT.d"
cat > "/etc/systemd/system/$UNIT.d/user-rieng.conf" <<EOF
# Sinh bởi scripts/bao-mat/chay-user-rieng.sh (mos2) — web không chạy root (sự cố 03/12/2026)
[Service]
User=$USR
Group=$USR
ExecStartPre=+/bin/sh -c '$CHOWN'
Environment=HOME=/tmp
NoNewPrivileges=yes
ProtectHome=yes
ProtectSystem=full
PrivateTmp=yes
PrivateDevices=yes
ProtectKernelTunables=yes
ProtectKernelModules=yes
ProtectControlGroups=yes
RestrictSUIDSGID=yes
LockPersonality=yes
EOF

systemctl daemon-reload
# systemd phải THẤY drop-in vừa ghi — sai thư mục thì dịch vụ không đổi gì mà các bước kiểm sau vẫn đạt (03/12/2026).
systemctl show -p DropInPaths --value "$UNIT" | grep -q user-rieng.conf || { echo "HỎNG: systemd không nhận drop-in user-rieng.conf của $UNIT"; exit 1; }
systemctl restart "$UNIT"
for i in $(seq 1 30); do
  MA=$(curl -s -o /dev/null -m 3 -w '%{http_code}' "http://127.0.0.1:$CONG/" 2>/dev/null || true)
  [[ "$MA" =~ ^[1-4][0-9][0-9]$ ]] && break; sleep 2
done
# Biến môi trường trỏ tới TỆP mà user mới không đọc được (khoá DKIM /etc/x.pem… — 03/12/2026 examweight
# và earns-io mất quyền đọc khoá ký thư, trang vẫn 200 nên kiểm HTTP không thấy). Cấp quyền đọc đúng tệp đó
# bằng ACL (giữ chủ root), không mở cả thư mục.
CAP=0
for pid in $(systemctl show "$UNIT" -p MainPID --value) $(pgrep -P "$(systemctl show "$UNIT" -p MainPID --value)" 2>/dev/null); do
  tr '\0' '\n' < /proc/$pid/environ 2>/dev/null | sed -nE 's/^[A-Z0-9_]+=(\/[^:]+)$/\1/p'
done | sort -u | while read -r f; do
  [ -f "$f" ] || continue; case "$f" in "$DIR"/*|/usr/*|/proc/*) continue;; esac
  # Đọc thật 1 byte: `test -r` của coreutils bản Rust (Ubuntu 26) bỏ qua ACL, báo sai (03/12/2026).
  sudo -u "$USR" head -c1 "$f" >/dev/null 2>&1 && continue
  setfacl -m "u:$USR:r" "$f"; d=$(dirname "$f"); while [ "$d" != / ]; do setfacl -m "u:$USR:x" "$d" 2>/dev/null || true; d=$(dirname "$d"); done
  echo "  cấp quyền đọc $f cho $USR (ACL)"; touch /run/chay-user-rieng.cap
done
[ -f /run/chay-user-rieng.cap ] && { rm -f /run/chay-user-rieng.cap; systemctl restart "$UNIT"; sleep 3; }
if systemctl is-active -q "$UNIT" && [[ "$MA" =~ ^[1-4][0-9][0-9]$ ]]; then
  echo "OK $UNIT: user=$USR · HTTP $MA trên $CONG"
else
  echo "HỎNG $UNIT (HTTP $MA) — tự gỡ drop-in, trả về như cũ"; journalctl -u "$UNIT" -n 15 --no-pager
  rm -f "/etc/systemd/system/$UNIT.d/user-rieng.conf"; systemctl daemon-reload; systemctl restart "$UNIT"; exit 1
fi
