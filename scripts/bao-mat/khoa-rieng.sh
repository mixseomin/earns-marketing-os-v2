#!/usr/bin/env bash
# Cho một dịch vụ chỉ nhận ĐÚNG những khoá nó dùng, thay vì nạp nguyên .env.production của mos2.
#
# VÌ SAO: 03/12/2026 box3 bị chiếm qua một web. Nhiều dịch vụ (outreach-web…) đang nạp
# EnvironmentFile=/opt/earns-marketing-os-v2/.env.production — 37 khoá của cả hệ — trong khi
# chỉ dùng vài cái. Một lỗ ở web nhỏ = lộ khoá của cả hệ.
#
# CÁCH: gom các khoá được nêu tên vào /etc/khoa/<unit>.env (root, 600 — systemd đọc bằng root
# rồi nạp vào dịch vụ), drop-in khoa-rieng.conf xoá EnvironmentFile cũ và trỏ sang tệp mới.
#
#   khoa-rieng.sh <unit> <cổng> KHOA [KHOA_MOI=tệp:KHOA_GOC] ...
#     KHOA                     lấy từ (các) EnvironmentFile hiện tại của unit
#     KHOA_MOI=tệp:KHOA_GOC    lấy KHOA_GOC trong tệp khác, đặt tên KHOA_MOI
#   khoa-rieng.sh --go <unit>  gỡ, trả về như cũ
#
# Tự kiểm: dịch vụ active + HTTP 1xx–4xx trên cổng; hỏng thì tự gỡ.
set -euo pipefail

if [ "${1:-}" = "--go" ]; then
  U="${2%.service}.service"; rm -f "/etc/systemd/system/$U.d/khoa-rieng.conf"; systemctl daemon-reload; systemctl restart "$U"; echo "đã gỡ"; exit 0
fi
UNIT="${1:?thiếu unit}"; UNIT="${UNIT%.service}.service"; CONG="${2:?thiếu cổng}"; shift 2   # có/không đuôi .service đều đúng thư mục drop-in
mkdir -p /etc/khoa; chmod 700 /etc/khoa
OUT="/etc/khoa/${UNIT%.service}.env"; TAM="$OUT.tam"; GOC="/etc/khoa/${UNIT%.service}.goc"
# Nguồn khoá = EnvironmentFile GỐC của unit, ghi lại ở lần chạy đầu. Chạy lại mà đọc
# EnvironmentFiles hiện tại thì chỉ thấy chính tệp đã lọc → thêm khoá mới báo THIẾU (03/12/2026).
[ -f "$GOC" ] || systemctl show "$UNIT" -p EnvironmentFiles --value | sed -E 's/ \(ignore_errors=[a-z]+\)//g' > "$GOC"
CU=$(cat "$GOC")
: > "$TAM"; chmod 600 "$TAM"

lay() { # lay <tệp...> <KHOA> → giá trị (dòng cuối thắng, như systemd)
  local k="${!#}"; local v=""; local f
  for f in "${@:1:$#-1}"; do [ -f "$f" ] && v=$(grep -E "^$k=" "$f" | tail -1 | cut -d= -f2- || true) && [ -n "$v" ] && break; done
  printf '%s' "$v"
}
for a in "$@"; do
  if [[ "$a" == *=*:* ]]; then moi="${a%%=*}"; r="${a#*=}"; v=$(lay "${r%%:*}" "${r#*:}")
  else moi="$a"; v=$(lay $CU "$a"); fi
  [ -n "$v" ] || { echo "THIẾU khoá $moi — dừng, chưa đổi gì"; rm -f "$TAM"; exit 1; }
  printf '%s=%s\n' "$moi" "$v" >> "$TAM"
done
mv "$TAM" "$OUT"

mkdir -p "/etc/systemd/system/$UNIT.d"
cat > "/etc/systemd/system/$UNIT.d/khoa-rieng.conf" <<EOF
# Sinh bởi scripts/bao-mat/khoa-rieng.sh (mos2) — chỉ nạp khoá dịch vụ này dùng (sự cố 03/12/2026)
[Service]
EnvironmentFile=
EnvironmentFile=$OUT
EOF
systemctl daemon-reload
# systemd phải THẤY drop-in vừa ghi — sai thư mục thì dịch vụ không đổi gì mà các bước kiểm sau vẫn đạt (03/12/2026).
systemctl show -p DropInPaths --value "$UNIT" | grep -q khoa-rieng.conf || { echo "HỎNG: systemd không nhận drop-in khoa-rieng.conf của $UNIT"; exit 1; }
systemctl restart "$UNIT"
for i in $(seq 1 30); do
  MA=$(curl -s -o /dev/null -m 3 -w '%{http_code}' "http://127.0.0.1:$CONG/" 2>/dev/null || true)
  [[ "$MA" =~ ^[1-4][0-9][0-9]$ ]] && break; sleep 2
done
if systemctl is-active -q "$UNIT" && [[ "$MA" =~ ^[1-4][0-9][0-9]$ ]]; then
  echo "OK $UNIT: $(wc -l < "$OUT") khoá trong $OUT · HTTP $MA"
else
  echo "HỎNG $UNIT (HTTP ${MA:-không trả}) — tự gỡ"; journalctl -u "$UNIT" -n 15 --no-pager
  rm -f "/etc/systemd/system/$UNIT.d/khoa-rieng.conf"; systemctl daemon-reload; systemctl restart "$UNIT"; exit 1
fi
