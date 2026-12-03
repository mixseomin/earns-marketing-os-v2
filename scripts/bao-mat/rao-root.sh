#!/usr/bin/env bash
# RÀO DỊCH VỤ PHẢI CHẠY ROOT — tầng B cho nhóm app không đổi sang user thường được (sự cố box3 03/12/2026).
#
# mos2-web, cty, etp2, studio, store, adfond-ai/be gọi script python/node đọc /root/.secrets, gọi
# `systemctl start`, cty còn ghi timer systemd + crontab. Đổi sang user thường là gãy cả loạt việc
# chạy tiền (ETP, QC). Nên vẫn chạy root, nhưng trong một cái rào systemd chặn đúng những chỗ mã độc
# 03/12 dùng để BÁM TRỤ và ĐÀO SÂU:
#   · /usr, /boot, /etc chỉ đọc (ProtectSystem=full) → không ghi /etc/ld.so.preload (rootkit libproc.so),
#     /etc/cron.*, /etc/rc.local, /etc/profile.d, /etc/passwd|shadow|sudoers, /usr/local/bin, /lib/systemd
#   · /root/.ssh/authorized_keys, /root/.profile|.bashrc, /var/spool/cron chỉ đọc (trừ --cron)
#   · bỏ quyền nhân: nạp module, mount/remount (SYS_ADMIN), ptrace tiến trình khác, raw IO, BPF, đổi giờ
#   · /proc/sys, /sys chỉ đọc; không tạo tệp setuid
# Giới hạn (nói thẳng): root trong rào vẫn đọc được khoá và vẫn gọi được systemd qua dbus — kẻ nhắm
# riêng vào box3 có đường vòng. Rào này chặn loại tấn công tự động như 03/12 (cài cron + ld.so.preload),
# và mọi chỗ ghi bị chặn đều KÊU (soi → Telegram 🔐 Bảo mật), không gãy im lặng.
#
#   rao-root.sh <unit> <cổng|-> [--ghi <đường dẫn trong /etc|/usr cần ghi>]… [--cron]
#   rao-root.sh --go <unit>      gỡ rào
#   rao-root.sh soi              (canh-doc-khoa soi gọi, 5 phút) in các lần ghi bị rào chặn
#   rao-root.sh ds               dịch vụ đang có rào
#
# Tự kiểm sau khi rào: dịch vụ active + HTTP 1xx–4xx + vào đúng namespace của tiến trình đang chạy
# thử ghi /etc, /usr/local/bin, authorized_keys (phải hỏng) và chỗ --ghi (phải được) + CapBnd không
# còn SYS_ADMIN. Hỏng bất kỳ → tự gỡ rào, chạy lại như cũ.
set -euo pipefail
TEN=rao-root.conf
MOC=/var/lib/rao-root.moc

case "${1:-}" in
--go)
  U="${2:?thiếu unit}"; U="${U%.service}"; rm -f "/etc/systemd/system/$U.service.d/$TEN"
  systemctl daemon-reload; systemctl restart "$U"; echo "đã gỡ rào, $U chạy như cũ"; exit 0;;
ds) ls /etc/systemd/system/*.service.d/$TEN 2>/dev/null | sed -E 's#.*/([^/]+)\.service\.d/.*#\1#'; exit 0;;
soi)
  TU_LUC=$(cat "$MOC" 2>/dev/null || date -d '-10 min' '+%F %T'); BAY_GIO=$(date '+%F %T'); echo "$BAY_GIO" > "$MOC"
  for U in $("$0" ds); do
    journalctl -u "$U" --since "$TU_LUC" --until "$BAY_GIO" -o cat --no-pager 2>/dev/null \
      | grep -iE 'EROFS|read-only file system' | head -3 | sed "s/^/· $U: /" | cut -c1-220 || true
  done
  exit 0;;
"") sed -n 2,26p "$0"; exit 2;;
esac

UNIT="${1:?thiếu unit}"; UNIT="${UNIT%.service}"; CONG="${2:?thiếu cổng (hoặc -)}"; shift 2
GHI=(); CRON=0
while [ $# -gt 0 ]; do case "$1" in --ghi) GHI+=("$2"); shift 2;; --cron) CRON=1; shift;; *) echo "tham số lạ: $1"; exit 2;; esac; done
systemctl cat "$UNIT" >/dev/null 2>&1 || { echo "không có unit $UNIT"; exit 1; }
[ "$(systemctl show -p User --value "$UNIT")" = "" ] || [ "$(systemctl show -p User --value "$UNIT")" = root ] || { echo "$UNIT không chạy root — dùng chay-user-rieng"; exit 1; }

D="/etc/systemd/system/$UNIT.service.d"; mkdir -p "$D"
CHI_DOC="-/root/.ssh/authorized_keys -/root/.ssh/authorized_keys2 -/root/.ssh/rc -/root/.profile -/root/.bashrc -/root/.bash_profile -/root/.bash_login"
[ "$CRON" = 1 ] || CHI_DOC="$CHI_DOC -/var/spool/cron"
{
  echo "# Sinh bởi mos2 scripts/bao-mat/rao-root.sh ($(date +%d/%m/%Y)) — gỡ: rao-root.sh --go $UNIT"
  echo "[Service]"
  echo "ProtectSystem=full"
  echo "ReadOnlyPaths=$CHI_DOC"
  for g in "${GHI[@]}"; do echo "ReadWritePaths=$g"; done
  echo "ProtectKernelModules=yes"
  echo "ProtectKernelTunables=yes"
  echo "RestrictSUIDSGID=yes"
  echo "LockPersonality=yes"
  echo "CapabilityBoundingSet=~CAP_SYS_ADMIN CAP_SYS_MODULE CAP_SYS_RAWIO CAP_SYS_BOOT CAP_SYS_PTRACE CAP_BPF CAP_PERFMON CAP_MAC_ADMIN CAP_MAC_OVERRIDE CAP_SYS_TIME CAP_AUDIT_CONTROL"
} > "$D/$TEN.moi"
mv "$D/$TEN.moi" "$D/$TEN"

go_lai() { echo "HỎNG: $1 → gỡ rào"; rm -f "$D/$TEN"; systemctl daemon-reload; systemctl reset-failed "$UNIT" 2>/dev/null || true; systemctl restart "$UNIT"; exit 1; }
systemctl daemon-reload
# systemd phải THẤY drop-in vừa ghi — sai thư mục thì dịch vụ không đổi gì mà các bước kiểm sau vẫn đạt (03/12/2026).
systemctl show -p DropInPaths --value "$UNIT" | grep -q "$TEN" || go_lai "systemd không nhận drop-in $TEN"
systemctl restart "$UNIT" || go_lai "không khởi động được"
sleep 3
for i in $(seq 1 40); do
  systemctl is-active -q "$UNIT" || go_lai "dịch vụ chết sau khi rào ($(systemctl is-active "$UNIT"))"
  [ "$CONG" = - ] && break
  MA=$(curl -s -o /dev/null -m 5 -w '%{http_code}' "http://127.0.0.1:$CONG/" || true)
  [[ "$MA" =~ ^[1-4][0-9][0-9]$ ]] && break
  [ "$i" = 40 ] && go_lai "HTTP cổng $CONG trả '$MA' sau 2 phút"
  sleep 3
done

# Thử trong ĐÚNG namespace của tiến trình đang chạy (không phải một bản giả lập).
P=$(systemctl show -p MainPID --value "$UNIT"); [ "${P:-0}" -gt 0 ] || go_lai "không có MainPID"
trong() { nsenter -t "$P" -m -- sh -c "$1" >/dev/null 2>&1; }
for t in /etc/.rao-thu /usr/local/bin/.rao-thu; do trong "touch $t" && { rm -f "$t"; go_lai "trong rào vẫn ghi được $t"; }; done
[ -f /root/.ssh/authorized_keys ] && trong "touch /root/.ssh/authorized_keys" && go_lai "trong rào vẫn ghi được authorized_keys"
for g in "${GHI[@]}"; do trong "touch $g/.rao-thu && rm -f $g/.rao-thu" || go_lai "chỗ --ghi $g không ghi được"; done
BND=$(awk '/^CapBnd/{print $2}' "/proc/$P/status")
(( (16#$BND >> 21) & 1 )) && go_lai "CapBnd vẫn còn CAP_SYS_ADMIN"
echo "OK $UNIT: đã rào (/etc /usr chỉ đọc, bỏ SYS_ADMIN/MODULE/PTRACE) · HTTP ${MA:-bỏ qua} · thử ghi /etc trong rào: bị chặn${GHI:+ · ghi được: ${GHI[*]}}"
